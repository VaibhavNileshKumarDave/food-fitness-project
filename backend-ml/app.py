import os
from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename

# Import your custom AI engines
from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients
from modules.scoring_logic import calculate_score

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
        
        # 6. Delete the temporary image to save server space
        os.remove(filepath)
        
        # 7. Return the perfect JSON to the frontend
        return jsonify({
            "status": "success",
            "data": final_result,
            "extract text": raw_text,
            "structured ingredients": structured_ingredients
        }), 200
        
    except Exception as e:
        # Fallback error handling
        if os.path.exists(filepath):
            os.remove(filepath)
        return jsonify({"status": "error", "message": str(e)}), 500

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