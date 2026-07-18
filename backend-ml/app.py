import os
import json
from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename

# Import your custom AI engines
from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients
from modules.scoring_logic import calculate_score
from modules.product_recommender import recommend_products
from modules import user_profile, exercise_recommender

import uuid

app = Flask(__name__)

# app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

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
    # 1. Check if the request contains a file
    if 'image' not in request.files:
        return jsonify({"status": "error", "message": "No image part in the request"}), 400
    
    file = request.files['image']
    
    if file.filename == '':
        return jsonify({"status": "error", "message": "No selected file"}), 400
        
    if not (file and allowed_file(file.filename)):
        return jsonify({
            "status": "error",
            "message": "Supported formats: PNG, JPG, JPEG, WEBP"
        }), 400
    
    try:
        # 2. Secure and save the file temporarily
        filename = f"{uuid.uuid4().hex}_{secure_filename(file.filename)}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        # 3. Run the AI Pipeline
        # OCR engine automatically decides whether preprocessing is required.
        raw_text = extract_text(filepath)
        
        if not raw_text:
            os.remove(filepath) # Cleanup
            return jsonify({"status": "error", "message": "Could not extract text from image"}), 400
            
        # 4. Clean the text into your structured dictionary format
        structured_ingredients = clean_ingredients(raw_text)
        
        # 5. Calculate the final score and color
        final_result = calculate_score(structured_ingredients)

        # Temporary user profile for testing
        user_profile = {
            "goal": "Weight Loss",
            "diet": "Vegetarian",
            "medical_conditions": [],
            "allergies": []
        }

        product = {
            "product_name": "",   # OCR currently doesn't know the product name
            "score": final_result["score"],
            "matched_ingredients": final_result["matched_ingredients"]
        }

        recommendation_result = recommend_products(
            product,
            user_profile
        )
        
        # 6. Delete the temporary image to save server space
        os.remove(filepath)
        
        # 7. Return the perfect JSON to the frontend
        return jsonify({
            "status": "success",

            "analysis": final_result,

            "recommendations": recommendation_result,

            "extract_text": raw_text,

            "structured_ingredients": structured_ingredients

        }), 200
        
    except Exception as e:
        # Fallback error handling
        if os.path.exists(filepath):
            os.remove(filepath)
        return jsonify({"status": "error", "message": str(e)}), 500
    
@app.route('/api/recommend-products', methods=['POST'])
def api_recommend_products():
    """
    Dedicated endpoint to generate personalized healthy product recommendations.
    Bypasses the OCR and scoring pipeline for products already identified.
    """
    try:
        # 1. Parse incoming JSON request
        data = request.get_json()
        
        if not data:
            return jsonify({
                "status": "error", 
                "message": "Invalid or missing JSON payload."
            }), 400
            
        # 2. Extract required fields
        product = data.get("product")
        user_profile = data.get("user_profile")
        
        # 3. Validate presence of required data
        if product is None or user_profile is None:
            return jsonify({
                "status": "error", 
                "message": "Both 'product' and 'user_profile' objects are required."
            }), 400
            
        # 4. Generate recommendations using the engine
        recommendation_result = recommend_products(product, user_profile)
        
        # 5. Return the JSON payload (unpacking the result into the root level)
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
    Analyze raw ingredient text (no OCR). Used by the bridge when it already
    has clean text (e.g. from Open Food Facts or manual paste).
    Expects JSON: { "ingredients_text": "Wheat Flour, Sugar, ..." }
    Returns the same shape as /api/analyze-label.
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
    Add (or update) an ingredient in the AI database so unrecognized items
    can be taught. Expects JSON:
      { "name": "hindustan unilever", "category": "harmful",
        "penalty": 10, "bonus": 0, "reason": "..." }
    category must be one of: good, neutral, warning, harmful
    Saves to data/ingredients_db.json and takes effect on the next analysis.
    """
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip().lower()
    category = (data.get('category') or '').strip().lower()

    if not name:
        return jsonify({"status": "error", "message": "name is required"}), 400
    if category not in ("good", "neutral", "warning", "harmful"):
        return jsonify({
            "status": "error",
            "message": "category must be one of: good, neutral, warning, harmful"
        }), 400

    penalty = data.get('penalty', 0)
    bonus = data.get('bonus', 0)
    reason = data.get('reason', f"User-added {category} ingredient.")

    db_path = "data/ingredients_db.json"
    try:
        with open(db_path, "r", encoding="utf-8") as f:
            db = json.load(f)
    except FileNotFoundError:
        db = {}

    db[name] = {
        "category": category,
        "penalty": penalty,
        "bonus": bonus,
        "reason": reason,
    }

    with open(db_path, "w", encoding="utf-8") as f:
        json.dump(db, f, indent=2, ensure_ascii=False)

    return jsonify({
        "status": "success",
        "message": f"Saved '{name}' as '{category}'",
        "total": len(db)
    }), 200

from modules import product_recommender 

app = Flask(__name__)

@app.route('/api/recommendations', methods=['POST'])
def generate_recommendations():
    """
    Accepts a raw user profile from the frontend/Node backend,
    validates it, and returns combined AI recommendations.
    """
    try:
        # 1. Accept real user profile data (Replaces the temporary hardcoded profile)
        raw_profile = request.get_json()
        
        if not raw_profile:
            return jsonify({
                "status": "error", 
                "message": "No user profile data provided in the request body."
            }), 400

        # 2. Normalize and Validate
        # This automatically applies all bounds checking and default fallbacks from user_profile.py
        # It will raise a ValueError if required fields (age, height, weight) are missing or invalid.
        clean_profile = user_profile.normalize_user_profile(raw_profile)
        
        # 3. Generate Intelligence
        # Both engines reuse the exact same normalized profile
        exercise_plan = exercise_recommender.recommend_exercises(clean_profile)
        product_plan = product_recommender.recommend_products(clean_profile) 
        
        # 4. Return Combined Output
        return jsonify({
            "status": "success",
            "data": {
                # Returning the clean profile is highly recommended so the frontend 
                # can display the calculated TDEE, BMI, and BMI Category without recalculating.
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
        # Gracefully handle validation errors (e.g., user entered age as -5)
        return jsonify({
            "status": "fail", 
            "message": str(ve)
        }), 400
        
    except Exception as e:
        # Catch-all for unexpected server errors (e.g., missing JSON files)
        return jsonify({
            "status": "error", 
            "message": "An internal server error occurred.",
            "details": str(e) # In production, you might want to log this instead of returning it
        }), 500

@app.route("/health")
def health():
    return {
        "status": "running",
        "service": "Food Fitness Backend"
    }, 200

# POST /api/recommend-products

# Run the server
if __name__ == '__main__':
    # host='0.0.0.0' allows other computers (like your teammates) to access it on the local network
    app.run(host='0.0.0.0', port=5001, debug=True) #When deploying, change it to debug=False