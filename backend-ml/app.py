from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients
from modules.scoring_logic import calculate_score

image_path = "uploads/test_image2.png"

# True = camera photo
# False = digital image
raw_text = extract_text(
    image_path,
    preprocess=False
)

ingredients = clean_ingredients(raw_text)

result = calculate_score(ingredients)

print("\n========== RESULT ==========")

print(f"Score : {result['score']}/100")
print(f"Color : {result['color']}")

print("\nMatched Ingredients")

for item in result["matched_ingredients"]:
    print(item)

print("\nUnknown Ingredients")

for item in result["unknown_ingredients"]:
    print(item)

# ingredient_list = clean_ingredients(raw_text)

# print("\n------ Ingredient List ------")

# for ingredient in ingredient_list:
#     print("•", ingredient)