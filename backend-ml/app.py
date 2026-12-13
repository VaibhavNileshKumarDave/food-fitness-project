import os
import json
import uuid
import logging
import threading
import pandas as pd
from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename

# Import your custom AI engines
from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients
from modules.scoring_logic import calculate_score
from modules import product_recommender
from modules import user_profile, exercise_recommender
from modules.recommendation_engine import RecommendationEngine

# --- NEW: Configure Production Logging ---
logging.basicConfig(level=logging.INFO, format='%(levelname)s: %(message)s')

app = Flask(__name__)
engine = RecommendationEngine()

# Ingredient DB helpers — absolute path so they work regardless of cwd,
# and a lock so concurrent gunicorn threads can't corrupt the file.
INGREDIENTS_DB_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "data", "ingredients_db.json"
)
_ingredients_lock = threading.Lock()


def _load_ingredients_db():
    try:
        with open(INGREDIENTS_DB_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        return {}


def _save_ingredients_db(db):
    with open(INGREDIENTS_DB_PATH, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=2, ensure_ascii=False)

# --- CORS: allow browser clients (Vite dev on :5173, bridge on :3000) ---
# The frontend normally talks to ML through the bridge, but any direct
# browser call also needs CORS headers or the request fails with
# "NetworkError when attempting to fetch resource."
@app.after_request
def apply_cors_headers(response):
    response.headers['Access-Control-Allow-Origin'] = '*'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PATCH, DELETE, OPTIONS'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    return response

# --- NEW: Strict API Schemas ---
REQUIRED_WORKOUT_FIELDS = [
    'Age', 'Height_cm', 'Weight_kg', 'Gender', 'Activity_Level', 
    'Fitness_Goal', 'Intensity', 'Frequency_Per_Week', 'Experience_Level',
    'Duration_Minutes' # Priority 1: Added to required fields
]

VALID_CATEGORIES = {
    'Gender': ['Male', 'Female'],
    'Activity_Level': ['Sedentary', 'Lightly Active', 'Active', 'Very Active'],
    'Fitness_Goal': ['Weight Loss', 'Muscle Gain', 'Maintenance', 'Flexibility'],
    'Intensity': ['Low', 'Medium', 'High'],
    'Medical_Condition': ['None', 'Diabetes', 'Hypertension', 'Joint Pain']
}

VALID_RANGES = {
    'Age': (10, 100),
    'Height_cm': (100, 250),
    'Weight_kg': (20, 300),
    'Duration_Minutes': (5, 240),
    'Frequency_Per_Week': (1, 14),
    'Experience_Level': (0, 20)
}

# ==========================================
# 1. Workout Recommendation Pipeline
# ==========================================

def validate_payload(data):
    """
    Priority 1 & 2: Validates data types, ranges, and categorical constraints 
    before it ever touches the Pandas DataFrame or ML models.
    """
    # Check for missing required fields
    missing = [f for f in REQUIRED_WORKOUT_FIELDS if f not in data]
    if missing:
        raise ValueError(f"Missing required fields: {missing}")
        
    # Validate Numeric Ranges and Types
    for field, (min_val, max_val) in VALID_RANGES.items():
        if field in data:
            try:
                val = float(data[field])
                if not (min_val <= val <= max_val):
                    raise ValueError(f"'{field}' must be between {min_val} and {max_val}.")
            except ValueError as e:
                # Catching float conversion failures (e.g., "abc")
                if "could not convert" in str(e).lower():
                    raise ValueError(f"'{field}' must be a valid number.")
                raise e # Re-raise the range error
                
    # Validate Categorical Strings
    for field, allowed_values in VALID_CATEGORIES.items():
        if field in data:
            # Title-case the input to ensure 'weight loss' matches 'Weight Loss'
            val = str(data[field]).strip().title()
            if val not in allowed_values:
                raise ValueError(f"Invalid '{field}'. Allowed values: {allowed_values}")
            data[field] = val # Overwrite with cleaned string
            
    # Default Medical Condition if missing
    if 'Medical_Condition' not in data or not data['Medical_Condition']:
        data['Medical_Condition'] = "None"
        
    return data

def preprocess_input(raw_data):
    """
    Transforms clean JSON into the exact feature DataFrame expected by the models.
    """
    df = pd.DataFrame([raw_data])
    
    # Cast to numeric safely (validated earlier)
    df['Height_cm'] = pd.to_numeric(df['Height_cm'])
    df['Weight_kg'] = pd.to_numeric(df['Weight_kg'])
    
    # Force BMI Calculation
    df['BMI'] = round(df['Weight_kg'].iloc[0] / ((df['Height_cm'].iloc[0] / 100) ** 2), 2)
        
    # Ordinal Encoding
    activity_map = {'Sedentary': 0, 'Lightly Active': 1, 'Active': 2, 'Very Active': 3}
    intensity_map = {'Low': 0, 'Medium': 1, 'High': 2}

    df['Activity_Level'] = activity_map[df['Activity_Level'].iloc[0]]
    df['Intensity'] = intensity_map[df['Intensity'].iloc[0]]
    
    # One-Hot Encoding
    df = pd.get_dummies(df, columns=['Gender', 'Fitness_Goal', 'Medical_Condition'], dtype=int)
    
    # Align with Training Features
    expected_training_columns = [
        'Age', 'Height_cm', 'Weight_kg', 'BMI', 'Activity_Level', 
        'Experience_Level', 'Duration_Minutes', 'Intensity', 
        'Frequency_Per_Week', 'Gender_Male', 'Fitness_Goal_Flexibility', 
        'Fitness_Goal_Maintenance', 'Fitness_Goal_Muscle Gain', 
        'Fitness_Goal_Weight Loss', 'Medical_Condition_Diabetes', 
        'Medical_Condition_Hypertension', 'Medical_Condition_Joint Pain', 
        'Medical_Condition_None'
    ]
    
    return df.reindex(columns=expected_training_columns, fill_value=0)

@app.route('/api/workout-recommendation', methods=['POST', 'OPTIONS'])
def recommend_workout():
    if request.method == 'OPTIONS':
        return ('', 204)
    try:
        user_raw_data = request.get_json()
        if not user_raw_data:
            return jsonify({'status': 'error', 'message': 'No JSON payload provided'}), 400
            
        # 1. Validate Input (Priority 1)
        clean_data = validate_payload(user_raw_data)
        
        # 2. Preprocess
        X_processed = preprocess_input(clean_data)
        
        # 3. Predict
        response_json = engine.get_recommendation(X_processed, clean_data)
        
        if "error" in response_json:
            logging.error(f"Engine Error: {response_json['error']}")
            return jsonify({'status': 'error', 'message': response_json["error"]}), 500
            
        # Priority 3: Add API versioning to response
        response_json['model_version'] = "v1.0"
        return jsonify(response_json), 200

    except ValueError as ve:
        # Client-side input errors
        logging.warning(f"Validation Error: {str(ve)}")
        return jsonify({'status': 'error', 'message': str(ve)}), 400
    except Exception as e:
        # Server/Model errors
        logging.error(f"Internal Server Error: {str(e)}", exc_info=True)
        return jsonify({'status': 'error', 'message': 'Internal Server Error'}), 500

# --- Upgraded Health Endpoint (Priority 2) ---
@app.route("/health")
def health():
    # Verify the ML estimators were loaded successfully.
    classifier_status = (
        getattr(engine, "workout_predictor", None) is not None
        and getattr(engine.workout_predictor, "model", None) is not None
    )
    regressor_status = (
        getattr(engine, "calorie_predictor", None) is not None
        and getattr(engine.calorie_predictor, "model", None) is not None
    )

    return jsonify({
        "status": "running",
        "service": "Food Fitness Backend",
        "ocr_engine": "tesseract",
        "models_loaded": {
            "workout_classifier": classifier_status,
            "calorie_regressor": regressor_status
        }
    }), 200

# ==========================================
# 2. Food Label & OCR Pipeline
# ==========================================

# Setup a temporary folder to hold uploaded images while processing
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Allow only image extensions to prevent malicious uploads
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/analyze-label', methods=['POST'])
def analyze_label():
    """
    Main API endpoint. Accepts an image, runs OCR, cleans text, and calculates health score.
    """
    if 'image' not in request.files:
        return jsonify({"status": "error", "message": "No image part in the request"}), 400
    
    file = request.files['image']
    
    if file.filename == '':
        return jsonify({"status": "error", "message": "No selected file"}), 400
        
    if not (file and allowed_file(file.filename)):
        return jsonify({"status": "error", "message": "Supported formats: PNG, JPG, JPEG, WEBP"}), 400
    
    filepath = None
    try:
        # Secure and save the file temporarily
        filename = f"{uuid.uuid4().hex}_{secure_filename(file.filename)}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # Run the AI Pipeline
        raw_text = extract_text(filepath)
        
        if not raw_text:
            os.remove(filepath)
            return jsonify({"status": "error", "message": "Could not extract text from image"}), 400
            
        structured_ingredients = clean_ingredients(raw_text)
        final_result = calculate_score(structured_ingredients)

        # Temporary user profile for testing
        user_profile_data = {
            "goal": "Weight Loss",
            "diet": "Vegetarian",
            "medical_conditions": [],
            "allergies": []
        }

        product = {
            "product_name": "", 
            "score": final_result["score"],
            "matched_ingredients": final_result["matched_ingredients"]
        }

        recommendation_result = product_recommender.recommend_products(
            product,
            user_profile_data
        )
        
        # Cleanup
        os.remove(filepath)
        
        return jsonify({
            "status": "success",
            "analysis": final_result,
            "recommendations": recommendation_result,
            "extract_text": raw_text,
            "structured_ingredients": structured_ingredients
        }), 200
        
    except Exception as e:
        if filepath and os.path.exists(filepath):
            os.remove(filepath)
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/recommend-products', methods=['POST'])
def api_recommend_products():
    """
    Dedicated endpoint to generate personalized healthy product recommendations.
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"status": "error", "message": "Invalid or missing JSON payload."}), 400
            
        product = data.get("product")
        user_profile_data = data.get("user_profile")
        
        if product is None or user_profile_data is None:
            return jsonify({"status": "error", "message": "Both 'product' and 'user_profile' objects are required."}), 400
            
        recommendation_result = product_recommender.recommend_products(product, user_profile_data)
        
        return jsonify({
            "status": "success",
            "category": recommendation_result.get("category"),
            "recommendation_reason": recommendation_result.get("recommendation_reason", []),
            "alternatives": recommendation_result.get("alternatives", [])
        }), 200
        
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/analyze-text', methods=['POST'])
def analyze_text():
    """
    Analyze raw ingredient text (no OCR).
    """
    data = request.get_json(silent=True) or {}
    text = data.get('ingredients_text', '')

    if not text:
        return jsonify({"status": "error", "message": "No ingredients_text provided"}), 400

    try:
        structured_ingredients = clean_ingredients(text)
        final_result = calculate_score(structured_ingredients)

        return jsonify({
            "status": "success",
            "analysis": final_result,
            "extract_text": text,
            "structured_ingredients": structured_ingredients
        }), 200

    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500

@app.route('/api/add-ingredient', methods=['POST'])
def add_ingredient():
    """
    Add (or update) an ingredient in the AI database.
    """
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip().lower()
    category = (data.get('category') or '').strip().lower()

    if not name:
        return jsonify({"status": "error", "message": "name is required"}), 400
    if category not in ("good", "neutral", "warning", "harmful"):
        return jsonify({"status": "error", "message": "category must be one of: good, neutral, warning, harmful"}), 400

    penalty = data.get('penalty', 0)
    bonus = data.get('bonus', 0)
    reason = data.get('reason', f"User-added {category} ingredient.")

    with _ingredients_lock:
        db = _load_ingredients_db()
        db[name] = {
            "category": category,
            "penalty": penalty,
            "bonus": bonus,
            "reason": reason,
        }
        _save_ingredients_db(db)

    return jsonify({
        "status": "success",
        "message": f"Saved '{name}' as '{category}'",
        "total": len(db)
    }), 200


@app.route('/api/delete-ingredient', methods=['POST'])
def delete_ingredient():
    """Remove an ingredient from the AI database."""
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip().lower()

    if not name:
        return jsonify({"status": "error", "message": "name is required"}), 400

    with _ingredients_lock:
        db = _load_ingredients_db()
        existed = db.pop(name, None) is not None
        if existed:
            _save_ingredients_db(db)

    return jsonify({
        "status": "success",
        "message": f"Deleted '{name}'" if existed else f"'{name}' was not in the database",
        "removed": existed,
        "total": len(db)
    }), 200

@app.route('/api/recommendations', methods=['POST'])
def generate_recommendations():
    """
    Returns combined AI recommendations for exercises and products based on user profile.
    """
    try:
        raw_profile = request.get_json()
        if not raw_profile:
            return jsonify({"status": "error", "message": "No user profile data provided."}), 400

        clean_profile = user_profile.normalize_user_profile(raw_profile)
        exercise_plan = exercise_recommender.recommend_exercises(clean_profile)
        product_plan = product_recommender.recommend_for_user_profile(clean_profile)
        
        return jsonify({
            "status": "success",
            "data": {
                "user_summary": {
                    "bmi": clean_profile["bmi"],
                    "bmi_category": clean_profile["bmi_category"],
                    "daily_calorie_target": clean_profile["daily_calorie_target"]
                },
                "recommendations": {
                    "exercises": exercise_plan,
                    "products": product_plan
                }
            }
        }), 200

    except ValueError as ve:
        return jsonify({"status": "fail", "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"status": "error", "message": "An internal server error occurred.", "details": str(e)}), 500

# @app.route("/health")
# def health():
#     return jsonify({
#         "status": "running",
#         "service": "Food Fitness Backend"
#     }), 200


if __name__ == '__main__':
    # Render (and most PaaS) inject $PORT and expect the app to bind to it.
    # Debug is OFF by default: Werkzeug's reloader spawns a second process,
    # which doubles the memory footprint of an already model-heavy service.
    port = int(os.environ.get("PORT", 5001))
    debug = os.environ.get("FLASK_DEBUG", "0") == "1"
    app.run(host='0.0.0.0', port=port, debug=debug)