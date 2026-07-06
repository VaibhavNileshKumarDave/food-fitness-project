import os
from flask import Flask, request, jsonify
from werkzeug.utils import secure_filename

# Import your custom AI engines
from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients
from modules.scoring_logic import calculate_score

app = Flask(__name__)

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
        
    if file and allowed_file(file.filename):
        try:
            # 2. Secure and save the file temporarily
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            
            # 3. Run the AI Pipeline
            # Note: preprocess=True because the final app will use mobile camera photos!
            raw_text = extract_text(filepath, preprocess=True)
            
            if not raw_text:
                os.remove(filepath) # Cleanup
                return jsonify({"status": "error", "message": "Could not extract text from image"}), 400
                
            # 4. Clean the text into your structured dictionary format
            structured_ingredients = clean_ingredients(raw_text)
            
            # 5. Calculate the final score and color
            final_result = calculate_score(structured_ingredients)
            
            # 6. Delete the temporary image to save server space
            # os.remove(filepath)
            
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
            
    else:
        return jsonify({"status": "error", "message": "Invalid file format. Use JPG or PNG."}), 400


# Run the server
if __name__ == '__main__':
    # host='0.0.0.0' allows other computers (like your teammates) to access it on the local network
    app.run(host='0.0.0.0', port=5001, debug=True)