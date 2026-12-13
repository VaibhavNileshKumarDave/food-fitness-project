# ocr_engine.py
"""
OCR engine backed by Tesseract (via pytesseract).

Why not EasyOCR?
----------------
EasyOCR pulls in PyTorch (~470 MB RSS just for `import torch`) and then loads
~530 MB of detection/recognition models. That made the service peak at ~1.3 GB
on startup — far above Render's 512 MB free instance — so the deploy was
OOM-killed before it could serve traffic.

Tesseract is a small native binary (~40 MB) and reads printed food labels well.
Tests on the sample label photos in `uploads/` showed that mild grayscale input
beats the old aggressive adaptive-threshold pipeline, so that is now the
default.
"""

import logging

import cv2
import pytesseract

logging.basicConfig(level=logging.INFO)

# Phone photos can be huge; cap the long edge to keep OCR fast and memory low.
MAX_DIMENSION = 1600


def _to_grayscale(image_path, max_dim=MAX_DIMENSION, enhance=False):
    """Load an image, downscale it if needed, and return a grayscale array."""

    img = cv2.imread(image_path)

    if img is None:
        raise FileNotFoundError(f"Image not found: {image_path}")

    h, w = img.shape[:2]

    if max(h, w) > max_dim:
        scale = max_dim / max(h, w)
        img = cv2.resize(
            img,
            (int(w * scale), int(h * scale)),
            interpolation=cv2.INTER_AREA,
        )

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # Mild local-contrast boost for washed-out photos. Off by default:
    # raw grayscale produced cleaner text on the sample labels.
    if enhance:
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        gray = clahe.apply(gray)

    return gray


def preprocess_image(image_path):
    """Backwards-compatible helper: grayscale + mild contrast enhancement."""
    return _to_grayscale(image_path, enhance=True)


def extract_text(image_path, preprocess=None):
    """
    Extract text using Tesseract.

    preprocess=None / False
        Raw grayscale (default — best results on printed labels).

    preprocess=True
        Grayscale + CLAHE contrast enhancement (useful for faded photos).
    """

    try:

        logging.info(f"Scanning image: {image_path}")

        image = _to_grayscale(image_path, enhance=bool(preprocess))

        # PSM 6: assume a single uniform block of text — a good fit for the
        # ingredients block on a food label.
        raw_text = pytesseract.image_to_string(
            image,
            lang="eng",
            config="--oem 3 --psm 6",
        )

        # Preserve reading order and match the old comma-separated output.
        lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
        extracted_text = ", ".join(lines)

        if not extracted_text:
            logging.warning("OCR finished but no readable text was found.")

        logging.info("OCR extraction completed successfully.")

        return extracted_text

    except Exception as e:
        raise RuntimeError(f"OCR extraction failed: {e}") from e
