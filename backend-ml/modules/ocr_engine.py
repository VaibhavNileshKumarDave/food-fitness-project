# ocr_engine.py

import cv2
import easyocr
import logging

logging.basicConfig(level=logging.INFO)

print("Loading OCR Model... (First run may take a few seconds)")
reader = easyocr.Reader(
    ['en'],
    gpu=False
)


def preprocess_image(image_path):
    """
    Image preprocessing for mobile camera photos
    and low-quality food labels.
    """

    img = cv2.imread(image_path)

    if img is None:
        raise FileNotFoundError(f"Image not found: {image_path}")

    # Resize (improves OCR)
    img = cv2.resize(
        img,
        None,
        fx=2,
        fy=2,
        interpolation=cv2.INTER_CUBIC
    )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Improve local contrast
    clahe = cv2.createCLAHE(
        clipLimit=2.0,
        tileGridSize=(8, 8)
    )

    gray = clahe.apply(gray)

    # Remove noise
    gray = cv2.medianBlur(gray, 3)

    # Adaptive Threshold
    gray = cv2.adaptiveThreshold(
        gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        31,
        11
    )

    return gray


def extract_text(image_path, preprocess=None):
    """
    Extract text using EasyOCR.

    preprocess=None
        Automatically chooses preprocessing.

    preprocess=True
        Force preprocessing.

    preprocess=False
        Skip preprocessing.
    """

    try:

        logging.info(f"Scanning image: {image_path}")

        if preprocess is None:

            img = cv2.imread(image_path)

            if img is None:
                raise FileNotFoundError(image_path)

            h, w = img.shape[:2]

            # Large images usually benefit from preprocessing
            preprocess = (h > 1200 or w > 1200)

        if preprocess:
            image = preprocess_image(image_path)
        else:
            image = image_path

        results = reader.readtext(
            image,
            detail=1,
            paragraph=False,
            decoder="beamsearch",
            batch_size=8,
            mag_ratio=3,
            width_ths=0.5,
            height_ths=0.5,
            contrast_ths=0.05,
            adjust_contrast=0.7
        )

        filtered = []

        for bbox, text, confidence in results:

            if confidence >= 0.30:

                x = bbox[0][0]
                y = bbox[0][1]

                filtered.append((y, x, text))

        # Preserve reading order
        filtered.sort(key=lambda item: (item[0], item[1]))

        extracted_text = ", ".join(
            text for _, _, text in filtered
        )

        logging.info("OCR extraction completed successfully.")

        return extracted_text

    except Exception as e:
        raise RuntimeError(f"OCR extraction failed: {e}")