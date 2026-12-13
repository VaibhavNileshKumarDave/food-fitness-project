# ocr_engine.py
"""
OCR engine backed by Tesseract.

Why not EasyOCR?
----------------
EasyOCR pulls in PyTorch (~470 MB RSS just for `import torch`) and then loads
~530 MB of detection/recognition models. That made the service peak at ~1.3 GB
on startup — far above Render's 512 MB free instance — so the deploy was
OOM-killed before it could serve traffic.

Why tesserocr (instead of the pytesseract CLI wrapper)?
-------------------------------------------------------
Render's native Python runtime does not let us `apt-get install tesseract-ocr`.
The `tesserocr` wheels on PyPI bundle libtesseract + libleptonica, so OCR works
with a plain `pip install` (no Docker, no system packages, ~126 MB peak for the
OCR process). `pytesseract` is kept as a fallback for machines that have the
system binary but not tesserocr.

Tests on the sample label photos in `uploads/` showed that mild grayscale input
beats the old aggressive adaptive-threshold pipeline, so that is now the
default.
"""

import logging
import os

import cv2
from PIL import Image

try:
    import tesserocr
    from tesserocr import PSM
except Exception:  # pragma: no cover - depends on the deployment environment
    tesserocr = None
    PSM = None

try:
    import pytesseract
except Exception:  # pragma: no cover
    pytesseract = None

logging.basicConfig(level=logging.INFO)

# Phone photos can be huge; cap the long edge to keep OCR fast and memory low.
MAX_DIMENSION = 1600

# Trained language data shipped with this service (see backend-ml/tessdata).
TESSDATA_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "tessdata"
)
ENG_TRAINEDDATA = os.path.join(TESSDATA_DIR, "eng.traineddata")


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


def _extract_with_tesserocr(gray):
    """Run the bundled Tesseract library (no external binary needed)."""

    # A fresh API object per call: PyTessBaseAPI is not thread-safe and
    # gunicorn serves requests from several threads. Init takes ~60ms.
    api = tesserocr.PyTessBaseAPI(
        path=TESSDATA_DIR,
        lang="eng",
        psm=PSM.SINGLE_BLOCK,  # PSM 6: a single uniform block of text
    )
    try:
        api.SetImage(Image.fromarray(gray))
        return api.GetUTF8Text()
    finally:
        api.End()


def _extract_with_pytesseract(gray):
    """Fallback for environments that have the system tesseract binary."""

    return pytesseract.image_to_string(
        gray,
        lang="eng",
        config="--oem 3 --psm 6",
    )


def _run_ocr(gray):
    if tesserocr is not None and os.path.exists(ENG_TRAINEDDATA):
        try:
            return _extract_with_tesserocr(gray)
        except Exception as e:
            logging.warning(f"tesserocr failed ({e}); trying pytesseract")

    if pytesseract is not None:
        return _extract_with_pytesseract(gray)

    raise RuntimeError(
        "No OCR backend available: install tesserocr (bundled Tesseract) "
        "or the system tesseract binary + pytesseract."
    )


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

        raw_text = _run_ocr(image)

        # Preserve reading order and match the old comma-separated output.
        lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
        extracted_text = ", ".join(lines)

        if not extracted_text:
            logging.warning("OCR finished but no readable text was found.")

        logging.info("OCR extraction completed successfully.")

        return extracted_text

    except Exception as e:
        raise RuntimeError(f"OCR extraction failed: {e}") from e
