import json
import os
from functools import lru_cache


# -----------------------------
# Global Fallback Constants
# -----------------------------
FALLBACK_RECOMMENDATIONS = [
    {
        "name": "Fresh Fruits",
        "reason": "Healthy whole-food snack.",
        "contains": [],
        "tags": ["general", "vegetarian", "vegan"]
    },
    {
        "name": "Roasted Chana",
        "reason": "High protein snack.",
        "contains": ["chickpea"],
        "tags": ["high_protein", "vegetarian", "vegan"]
    },
    {
        "name": "Mixed Nuts",
        "reason": "Rich in healthy fats.",
        "contains": ["almond", "cashew", "peanut"],
        "tags": ["weight_gain", "vegetarian"]
    }
]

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

def _filter_allergies(recommendations, user_profile):
    """
    Filter out recommendations that contain user allergens.
    """
    user_allergies = set(allergen.lower() for allergen in user_profile.get("allergies", []))
    
    if not user_allergies:
        return recommendations

    safe_recommendations = []
    
    for item in recommendations:
        # Extract the ingredients the product contains
        contains = set(ingredient.lower() for ingredient in item.get("contains", []))
        
        # If there is no overlap between allergens and ingredients, keep the product
        if not user_allergies.intersection(contains):
            safe_recommendations.append(item)

    return safe_recommendations

def _build_recommendation_reason(category, score, user_profile, allergens_removed):
    """
    Construct a human-readable explanation of how the recommendations were generated.
    """
    reasons = []

    # 1. Category
    display_category = category.capitalize() if category != "unknown" else "Unknown (Fallback applied)"
    reasons.append(f"Detected category: {display_category}.")

    # 2. Score
    if score >= 80:
        reasons.append(f"Product health score is high ({score}/100).")
    elif score >= 50:
        reasons.append(f"Product health score is moderate ({score}/100).")
    else:
        reasons.append(f"Product health score is low ({score}/100).")

    # 3. User Goals
    goal = user_profile.get("goal", "").replace("_", " ").title()
    if goal:
        reasons.append(f"Recommendations prioritized for {goal}.")

    # 4. Medical Conditions
    for condition in user_profile.get("medical_conditions", []):
        formatted_condition = condition.replace("_", " ").title()
        reasons.append(f"Applied {formatted_condition}-friendly filtering.")

    # 5. Allergies
    if allergens_removed:
        reasons.append("Removed products containing allergens.")

    return reasons

def recommend_products(product, user_profile):
    """
    Generate personalized healthy product recommendations.
    """
    recommendation_db = load_recommendations()

    category = detect_product_category(
        product_name=product.get("product_name", ""),
        matched_ingredients=product.get("matched_ingredients", []),
        recommendation_db=recommendation_db
    )

    # -----------------------------
    # Step 5: Cross-Category Routing
    # -----------------------------
    if category is None:
        category_label = "unknown"
        raw_recommendations = FALLBACK_RECOMMENDATIONS
    else:
        category_label = category
        category_data = recommendation_db.get(category, {})
        
        # Look for routing targets, default to itself if not found
        target_categories = category_data.get("recommend_to", [category])

        raw_recommendations = []
        for target_cat in target_categories:
            raw_recommendations.extend(
                _select_recommendations(
                    target_cat,
                    user_profile,
                    recommendation_db
                )
            )

    # Filter Allergies
    safe_recommendations = _filter_allergies(raw_recommendations, user_profile)
    allergens_removed = len(safe_recommendations) < len(raw_recommendations)

    # Deduplicate
    unique_recommendations = _deduplicate_recommendations(safe_recommendations)

    # Scale by Score
    score = product.get("score", 100)

    if score >= 80:
        final_recommendations = unique_recommendations[:2]
    elif score >= 60:
        final_recommendations = unique_recommendations[:3]
    elif score >= 40:
        final_recommendations = unique_recommendations[:5]
    else:
        final_recommendations = unique_recommendations[:7]

    # Build the explanation
    explanation = _build_recommendation_reason(
        category=category_label,
        score=score,
        user_profile=user_profile,
        allergens_removed=allergens_removed
    )

    # Future ML recommendation hook
    # recommendations = ml_model.predict(...)

    return {
        "category": category_label,
        "recommendation_reason": explanation,
        "alternatives": final_recommendations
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
