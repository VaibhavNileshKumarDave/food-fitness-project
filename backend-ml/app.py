from modules.ocr_engine import extract_text
from modules.text_cleaner import clean_ingredients

image_path = 'uploads/nutritional-information-and-ingredients-on-a-packet-of-potato-chips-D3CKRT.jpg'

text = extract_text(image_path)
clean_text = clean_ingredients(text)

print(clean_text)