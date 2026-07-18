import json
import os
from functools import lru_cache

from modules import nutrition_rules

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

# Future improvement

# Currently:

# if keyword in searchable_text:
#     score += 1

# All keywords have equal weight.

# Example

# chips

# and

# potato

# both contribute

# +1

# Later you could support weighted keywords in recommendations.json.

# Example

# "keywords":[
#     {"name":"chips","weight":3},
#     {"name":"potato","weight":1}
# ]

# Not necessary now.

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

    # 2. Goal-based recommendations
    if nutrition_rules.is_weight_loss(user_profile):
        recommendations.extend(recommendation_sets.get("weight_loss", []))
        
    if nutrition_rules.is_weight_gain(user_profile):
        recommendations.extend(recommendation_sets.get("weight_gain", []))

    # 3. Medical condition recommendations
    if nutrition_rules.is_diabetic(user_profile):
        recommendations.extend(recommendation_sets.get("diabetes", []))
        
    if nutrition_rules.is_hypertension(user_profile):
        recommendations.extend(recommendation_sets.get("hypertension", []))

    # 4. Specific nutrient requirements
    if nutrition_rules.is_high_protein(user_profile):
        recommendations.extend(recommendation_sets.get("high_protein", []))

    # 5. Diet-based recommendations
    if nutrition_rules.is_vegetarian(user_profile):
        recommendations.extend(recommendation_sets.get("vegetarian", []))
        
    if nutrition_rules.is_vegan(user_profile):
        recommendations.extend(recommendation_sets.get("vegan", []))

    return recommendations

# Small improvement

# Instead of

# diet = ...

# then

# if "vegetarian" in diet

# I'd use

# nutrition_rules.is_vegetarian(profile)

# nutrition_rules.is_vegan(profile)

# You already wrote those helper functions.

# Use them here too.

# That keeps all diet logic inside one file.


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

# Tiny suggestion

# If there are no medical conditions, you currently skip that section.

# That's perfectly fine.

# Later you might also mention diet.

# Example

# Applied Vegetarian preferences.

# Not required.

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

def recommend_for_user_profile(profile):
    """
    Generate general food recommendations based ONLY on user profile
    (no specific product). Good for the guest / recommendations-first flow.

    Iterates all categories, collects profile-filtered recommendations,
    deduplicates, and returns the top results.
    """
    recommendation_db = load_recommendations()

    raw = []
    for category, cat_data in recommendation_db.items():
        target_cats = cat_data.get("recommend_to", [category])
        for tcat in target_cats:
            raw.extend(_select_recommendations(tcat, profile, recommendation_db))

    raw = _filter_allergies(raw, profile)
    recs = _deduplicate_recommendations(raw)

    # Return a sensible number
    return {"alternatives": recs[:10], "recommendation_reason": ["General recommendations based on your profile."]}


# Minor Improvements
# 1. Normalize User Profile

# Currently

# recommend_products(product,user_profile)

# assumes the profile is already normalized.

# I'd do this at the beginning:

# user_profile = user_profile.normalize_user_profile(user_profile)

# (or whatever name you imported).

# That guarantees every caller gets the same behavior.

# 2. Better Category Matching

# Current

# keyword in searchable_text

# can produce false positives.

# Example

# bar

# ↓

# protein bar

# ↓

# energy bar

# ↓

# chocolate bar

# Later

# Regex word boundaries would be even better.

# Not necessary now.

# 3. Recommendation Ranking

# Right now

# general

# ↓

# weight_loss

# ↓

# vegetarian

# ↓

# ...

# are simply concatenated.

# Later you can score each recommendation.

# Example

# Weight Loss

# +5

# Vegetarian

# +3

# High Protein

# +2

# Then sort.

# That will be Phase 3.

# 4. BMI Integration

# You created

# BMI

# BMI Category

# Calories

# in user_profile.py.

# But they aren't used yet.

# Example

# if nutrition_rules.is_obese(profile):

# recommend

# Low calorie snacks

# instead of

# Mixed Nuts

# Similarly,

# if nutrition_rules.is_underweight(profile):

# prioritize energy-dense but healthy foods.

# This is the biggest missing piece in personalization.

# 5. Daily Calories

# You compute

# daily_calorie_target

# but don't use it yet.

# Future idea:

# 1200 kcal target

# ↓

# Recommend low-calorie snacks

# 3000 kcal target

# ↓

# Recommend calorie-dense snacks