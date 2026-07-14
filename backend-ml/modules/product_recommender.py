import json
import os
from functools import lru_cache


@lru_cache(maxsize=1)
def load_recommendations(json_path="data/recommendations.json"):
    """
    Load the recommendation database from JSON.

    The database is cached after the first load to avoid
    reading the JSON file on every API request.

    Args:
        json_path (str): Path to recommendations.json

    Returns:
        dict: Recommendation database
    """

    if not os.path.exists(json_path):
        raise FileNotFoundError(
            f"Recommendation database not found at '{json_path}'. "
            "Please ensure 'data/recommendations.json' exists."
        )

    try:
        with open(json_path, "r", encoding="utf-8") as file:
            recommendations = json.load(file)

        if not isinstance(recommendations, dict):
            raise ValueError(
                "Recommendation database must be a JSON object."
            )

        return recommendations

    except json.JSONDecodeError as e:
        raise ValueError(
            f"Invalid JSON format in '{json_path}'.\n{e}"
        )

def detect_product_category(
    product_name,
    matched_ingredients,
    recommendation_db
):
    """
    Detect the product category using:

    1. Product name
    2. Matched ingredients
    3. Category keywords

    Returns:
        str | None
    """

    product_name = (product_name or "").lower()

    # -----------------------------
    # Step 1
    # Build searchable text
    # -----------------------------

    ingredient_text = " ".join(
        item.get("ingredient", "").lower()
        for item in matched_ingredients
    )

    searchable_text = f"{product_name} {ingredient_text}"

    # -----------------------------
    # Step 2
    # Find best matching category
    # -----------------------------

    best_category = None
    best_score = 0

    for category, data in recommendation_db.items():

        score = 0

        keywords = data.get("keywords", [])

        for keyword in keywords:

            keyword = keyword.lower()

            if keyword in searchable_text:
                score += 1

        if score > best_score:
            best_score = score
            best_category = category

    # -----------------------------
    # Step 3
    # Confidence Check
    # -----------------------------

    if best_score == 0:
        return None

    return best_category

def _select_recommendations(category, user_profile, recommendation_db):
    """
    Select recommendation lists based on the user's profile.
    """

    if category not in recommendation_db:
        return []

    category_data = recommendation_db[category]
    recommendations = []

    recommendation_sets = category_data.get("recommendations", {})

    # Always include general recommendations
    recommendations.extend(
        recommendation_sets.get("general", [])
    )

    # Goal-based recommendations
    goal = user_profile.get("goal", "").lower().replace(" ", "_")

    if goal:
        recommendations.extend(
            recommendation_sets.get(goal, [])
        )

    # Medical-condition recommendations
    for condition in user_profile.get("medical_conditions", []):

        key = condition.lower().replace(" ", "_")

        recommendations.extend(
            recommendation_sets.get(key, [])
        )

    # Diet-based recommendations
    diet = user_profile.get("diet", "").lower()

    if diet:
        recommendations.extend(
            recommendation_sets.get(diet, [])
        )

    return recommendations

def _deduplicate_recommendations(recommendations):
    """
    Remove duplicate products while preserving order.
    """

    seen = set()
    unique = []

    for item in recommendations:

        name = item["name"].lower()

        if name not in seen:
            seen.add(name)
            unique.append(item)

    return unique

def recommend_products(product, user_profile):
    """
    Generate personalized healthy product recommendations.

    Args:
        product (dict):
            {
                "product_name": "...",
                "score": ...,
                "matched_ingredients": [...]
            }

        user_profile (dict)

    Returns:
        dict
    """

    recommendation_db = load_recommendations()

    category = detect_product_category(
        product_name=product.get("product_name", ""),
        matched_ingredients=product.get("matched_ingredients", []),
        recommendation_db=recommendation_db
    )

    if category is None:
        return {
            "category": "unknown",
            "alternatives": []
        }

    recommendations = _select_recommendations(
        category,
        user_profile,
        recommendation_db
    )

    recommendations = _deduplicate_recommendations(
        recommendations
    )

    score = product.get("score", 100)

    # Healthy products don't need many alternatives
    if score >= 80:
        recommendations = recommendations[:2]

    elif score >= 60:
        recommendations = recommendations[:3]

    elif score >= 40:
        recommendations = recommendations[:5]

    else:
        recommendations = recommendations[:7]

    return {
        "category": category,
        "alternatives": recommendations
    }

# load_recommendations()
# detect_product_category(
#     product_name,
#     matched_ingredients,
#     recommendation_db
# )
# recommend_products(product, user_profile)

# Expected Final Inpul JSON

# {
#     "product": {
#         "name": "Kurkure Masala Munch",
#         "score": 42,
#         "color": "Red",
#         "ingredients": [...]
#     },

#     "user": {
#         "age": 23,
#         "gender": "Male",
#         "height": 180,
#         "weight": 92,

#         "goal": "Weight Loss",

#         "medical_conditions": [
#             "Diabetes"
#         ],

#         "allergies": [
#             "Peanut"
#         ],

#         "diet": "Vegetarian"
#     }
# }

# THREE INPUTS
# Product

# ↓

# Product Rating

# ↓

# User Health Profile

# ↓

# Recommendation
