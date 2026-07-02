import re

def clean_ingredients(text):
    """
    Clean OCR output and return ingredient list.
    """

    # lowercase
    text = text.lower()

    # Keep letters, numbers, comma, semicolon, parentheses
    text = re.sub(r"[^a-z0-9(),;\s]", "", text)

    # Remove everything before INGREDIENTS
    match = re.search(
        r"ingredients\s*:?(.*)",
        text,
        flags=re.IGNORECASE | re.DOTALL
    )

    if match:
        text = match.group(1)

    # Stop at common ending keywords
    stop_words = [
        "contains",
        "storage",
        "allergen",
        "manufactured",
        "best before",
        "nutrition"
    ]

    for word in stop_words:

        idx = text.find(word)

        if idx != -1:
            text = text[:idx]
            break

    # Remove brackets but keep inside text
    text = text.replace("(", ",")
    text = text.replace(")", ",")

    # Replace semicolon with comma
    text = text.replace(";", ",")

    # Remove duplicate commas
    text = re.sub(r",+", ",", text)

    # Remove multiple spaces
    text = re.sub(r"\s+", " ", text)

    # Split
    ingredients = text.split(",")

    # Clean list
    ingredients = [
        ingredient.strip()
        for ingredient in ingredients
        if ingredient.strip()
    ]

    return ingredients