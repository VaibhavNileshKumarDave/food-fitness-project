import cv2
import easyocr

print("Loading OCR Model... (First run may take a few seconds)")
reader = easyocr.Reader(['en'])


def preprocess_image(image_path):
    img = cv2.imread(image_path)

    if img is None:
        raise FileNotFoundError(image_path)

    # Enlarge image
    img = cv2.resize(
        img,
        None,
        fx=2,
        fy=2,
        interpolation=cv2.INTER_CUBIC
    )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Slight denoise
    gray = cv2.GaussianBlur(gray, (3,3), 0)

    return gray


def extract_text(image_path, preprocess=False):
    try:
        """
        Extract text using EasyOCR.

        preprocess=False
            Use for digital images.

        preprocess=True
            Use for mobile camera photos.
        """

        print(f"\nScanning: {image_path}")

        if preprocess:
            image = preprocess_image(image_path)
        else:
            image = image_path

        result = reader.readtext(
            image,
            detail=0,
            paragraph=False,
            decoder="beamsearch",
            batch_size=8,
            mag_ratio=3,
            width_ths=0.5,
            height_ths=0.5,
            contrast_ths=0.05,
            adjust_contrast=0.7
        )

        extracted_text = ", ".join(result)

        print("\n--- Extracted Text ---")
        print(extracted_text)

        return extracted_text
    
    except Exception as e:
        print(f"Error: {e}. Make sure 'test_image.jpg' exists in the folder!")

# for bbox, text, confidence in result:
#     if confidence > 0.80:
#         print(text)