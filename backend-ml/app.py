from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients


image_path = "uploads/test_image2.png"

# True = camera photo
# False = digital image
raw_text = extract_text(
    image_path,
    preprocess=False
)

ingredient_list = clean_ingredients(raw_text)

print("\n------ Ingredient List ------")

for ingredient in ingredient_list:
    print("•", ingredient)