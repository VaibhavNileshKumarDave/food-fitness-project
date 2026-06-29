import easyocr

print("Loading OCR Model... (This takes a moment on the first run)")
# Initialize the reader for English
reader = easyocr.Reader(['en'])

# We need an image to test. 
# Make sure you put a picture named 'test_image.jpg' in this same folder.
# image_path = 'test_image.jpg'

def extract_text(image_path):
    try:
        print(f"Scanning {image_path}...")
        # detail=0 returns just the pure text strings, not the bounding box coordinates
        result = reader.readtext(image_path, detail=0) 
        
        print("\n--- Extracted Text ---")
        # Join the array of text into one clean paragraph
        extracted_string = " ".join(result)
        print(extracted_string)

        return extracted_string
    
    except Exception as e:
        print(f"Error: {e}. Make sure 'test_image.jpg' exists in the folder!")

# for bbox, text, confidence in result:
#     if confidence > 0.80:
#         print(text)