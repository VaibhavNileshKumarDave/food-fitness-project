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

    h, w = img.shape[:2]

    # Resize DOWN if too large (prevents OOM on CPU)
    max_dim = 1200
    if h > max_dim or w > max_dim:
        scale = max_dim / max(h, w)
        new_w = int(w * scale)
        new_h = int(h * scale)
        img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)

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
            decoder="greedy",
            batch_size=4,
            width_ths=0.5,
            height_ths=0.5,
            contrast_ths=0.05,
            adjust_contrast=0.5
        )

        filtered = []

        for bbox, text, confidence in results:

            # if confidence >= 0.30:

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
    
# What I Would Improve

# These aren't bugs—they'll make the recommender much smarter.

# 1. Don't Store Routines as Plain Strings ⭐⭐⭐⭐⭐

# Current:

# "routines": [
#     "High-Intensity Interval Training (HIIT) - 15-20 mins"
# ]

# The Python code will later need to parse this text.

# Instead, make it structured.

# Example:

# {
#     "exercise": "HIIT",
#     "duration": "15-20 mins",
#     "type": "Cardio",
#     "intensity": "High"
# }

# Then your recommender can do things like:

# Only show cardio

# OR

# Only show strength

# OR

# Change duration

# without string parsing.

# 2. Frequency

# Current

# "frequency"

# ↓

# "4-5 days per week"

# Better

# "frequency": {
#     "days_per_week": 5
# }

# or

# "frequency": "5 days/week"

# A consistent format is easier to display and process.

# 3. Calories Burned

# Very useful later.

# Example

# {
#     "exercise": "Walking",
#     "duration": "45 min",
#     "estimated_calories": "250-350"
# }

# Users love seeing this.

# 4. Difficulty

# Instead of relying only on

# intensity_notes

# I'd add each exercise's difficulty.

# Example

# {
#     "exercise": "Pushups",

#     "difficulty":"Intermediate"
# }

# Then

# Beginner

# ↓

# Automatically excluded.

# 5. Equipment

# Example

# {
#     "equipment":"None"
# }

# or

# "equipment":"Gym"

# Some users don't have gym access.

# 6. BMI Modifications

# Right now

# Weight Loss

# ↓

# Same plan

# for

# Overweight

# and

# Obese

# That's not ideal.

# Eventually add

# "bmi_modifications": {
#     "Obese":[
#         "Avoid jumping exercises initially.",
#         "Start with walking and cycling."
#     ],
#     "Underweight":[
#         "Avoid excessive cardio."
#     ]
# }
# 7. Age Modifications

# Very useful.

# Example

# "age_modifications": {
#     "Senior":[
#         "Low impact exercises.",
#         "Balance training."
#     ]
# }
# 8. Safety Notes

# Instead of mixing them inside modifications,

# I'd create

# "safety_notes": {
#     "general":[
#         "...",
#         "..."
#     ]
# }

# Then every recommendation automatically includes them.

# Suggested Structure

# I'd slightly redesign each routine like this:

# {
#   "exercise": "Brisk Walking",
#   "type": "Cardio",
#   "duration": "45 mins",
#   "frequency": "5 days/week",
#   "difficulty": "Beginner",
#   "equipment": "None",
#   "estimated_calories": "250-350"
# }

# This gives your recommender much more flexibility without complicating the JSON.