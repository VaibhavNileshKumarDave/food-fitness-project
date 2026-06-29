import re


def clean_ingredients(text):
    """
    Clean OCR extracted ingredient text.

    Steps:
    1. Convert to lowercase.
    2. Remove unwanted characters while keeping commas.
    3. Split into a list using commas.
    4. Strip leading/trailing spaces from each ingredient.
    5. Remove empty items.
    """

    # Convert to lowercase
    text = text.lower()

    # Keep only letters, numbers, spaces and commas
    # Removes symbols like ., /, %, :, ;, @, #, etc.
    text = re.sub(r"[^a-z0-9,\s]", "", text)

    # Replace multiple spaces with a single space
    text = re.sub(r"\s+", " ", text)

    # Split by commas
    ingredients = text.split(",")

    # Remove leading/trailing spaces and empty strings
    ingredients = [item.strip() for item in ingredients if item.strip()]

    return ingredients