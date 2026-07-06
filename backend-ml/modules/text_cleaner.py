import re

# --------------------------------------------------
# OCR Corrections
# --------------------------------------------------

OCR_FIXES = {
    "floke": "flake",
    "cereol": "cereal",
    "masur": "masoor",
    "dol": "dal",
    "chona": "chana",
    "cndiments": "condiments",
    "asafoefido": "asafoetida",
    "hlour": "flour",
    "flators": "flavors",
    "naturil": "natural",
    "mlk": "milk",
    "sugor": "sugar",
    "e16oc": "e160c",
    "e3oo": "e300",
    "o1": "oil",
    "veqetable": "vegetable",
    "coo": "coco",
}

# --------------------------------------------------
# Marketing words
# --------------------------------------------------

MARKETING_PHRASES = [
    "contains added flavour",
    "contains added flavor",
    "natural flavouring substance",
    "natural flavoring substance",
    "serving suggestion",
    "best before",
    "storage",
    "manufactured",
    "nutrition facts",
    "nutrition information"
]

# --------------------------------------------------
# Ignore standalone tokens
# --------------------------------------------------

IGNORE_TOKENS = {
    "",
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "%",
    "ingredient",
    "ingredients"
}

# --------------------------------------------------
# Compound ingredient suffixes
# --------------------------------------------------

COMPOUND_SUFFIXES = {
    "powder",
    "flour",
    "meal",
    "flakes",
    "flake",
    "oil",
    "salt",
    "extract",
    "flavor",
    "flavour",
    "seasoning",
    "dal",
    "nut",
    "starch"
}

def normalize_ocr(text):
    for wrong, correct in OCR_FIXES.items():
        text = re.sub(rf"\b{re.escape(wrong)}\b", correct, text)
    return text

def remove_marketing_text(text):

    lower = text.lower()

    for phrase in MARKETING_PHRASES:
        idx = lower.find(phrase)

        if idx != -1:
            return text[:idx]

    return text

def normalize_enumbers(text):

    text = re.sub(r"e(\d)o(\d)", r"e\g<1>0\2", text)

    text = re.sub(r"e(\d)([o])([o])", r"e\g<1>00", text)

    return text

def remove_noise(text):

    text = re.sub(r"\b\d\b", " ", text)

    text = re.sub(r"\s+", " ", text)

    return text

def remove_marketing_text(text):

    lower = text.lower()

    text = normalize_ocr(text)

    text = normalize_enumbers(text)

    text = remove_marketing_text(text)

    text = remove_noise(text)

    for phrase in MARKETING_PHRASES:
        idx = lower.find(phrase)

        if idx != -1:
            return text[:idx]

    return text

def clean_ingredients(text):
    """
    Clean OCR output and extract structured ingredient data (Name, Value, Unit, Position).
    """
    text = text.lower()

    # CRITICAL FIX: Added \[\] so square brackets aren't deleted before we can split them!
    text = re.sub(r"[^a-z0-9(),;\[\]\s%]", "", text)

    match = re.search(
        r"ingredients\s*:?(.*)",
        text,
        flags=re.IGNORECASE | re.DOTALL
    )

    if match:
        text = match.group(1)

    stop_words = ["contains", "storage", "allergen", "manufactured", "best before", "nutrition"]
    for word in stop_words:
        idx = text.find(word)
        if idx != -1:
            text = text[:idx]
            break
    
    # NEW FIX: Remove brackets specifically around percentages so they stay attached to the ingredient name
    # Turns "Milk Chocolate (31%)" into "Milk Chocolate 31%"
    text = re.sub(r'\(\s*(\d+\.?\d*\s*%)\s*\)', r' \1', text)
    text = re.sub(r'\[\s*(\d+\.?\d*\s*%)\s*\]', r' \1', text)

    text = text.replace("(", ",")
    text = text.replace(")", ",")
    text = text.replace("[", ",")
    text = text.replace("]", ",")
    text = text.replace(";", ",")

    text = re.sub(r",+", ",", text)
    text = re.sub(r"\s+", " ", text)

    raw_ingredients = text.split(",")
    
    structured_ingredients = []
    
    # Loop through the raw list and apply the Value Extraction logic
    for index, item in enumerate(raw_ingredients):
        item = item.strip()
        if not item:
            continue
            
        value = None
        unit = None
        name = item
        
        # Regex Case 1: Percentage Found (e.g., "wheat flour 37%")
        pct_match = re.search(r'(\d+\.?\d*)\s*%', item)
        if pct_match:
            value = float(pct_match.group(1))
            unit = "%"
            # Remove the number and % from the name
            name = re.sub(r'\d+\.?\d*\s*%', '', item).strip()
        else:
            # Regex Case 2: Grams or Milligrams Found (e.g., "sugar 25g", "sodium 500mg")
            g_match = re.search(r'(\d+\.?\d*)\s*(mg|g)\b', item)
            if g_match:
                value = float(g_match.group(1))
                unit = g_match.group(2)
                # Remove the number and unit from the name
                name = re.sub(r'\d+\.?\d*\s*(mg|g)\b', '', item).strip()

        # Case 3: Nothing Found -> value and unit remain None
        
        structured_ingredients.append({
            "name": name,
            "value": value,
            "unit": unit,
            "position": index
        })

    return structured_ingredients