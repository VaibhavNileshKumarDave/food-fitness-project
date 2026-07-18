import json
import os
from rapidfuzz import process, fuzz

def load_ingredients_db(json_path="data/ingredients_db.json"):
    if not os.path.exists(json_path):
        raise FileNotFoundError(f"Database file not found at '{json_path}'")
    with open(json_path, "r", encoding="utf-8") as file:
        return json.load(file)

# Position-based weightage fallback (Jya packet par % nathi lakhelu)
POSITION_WEIGHTS = [0.40, 0.30, 0.20, 0.10]

def calculate_score(ingredients):
    DB = load_ingredients_db()
    DB_KEYS = list(DB.keys())

    matched = []
    unknown = []
    
    # Score Tracking Variables
    goodness_impact = 0
    harmness_impact = 0
    total_real_weight = 0
    total_calculated_weight = 0
    risk_alerts = []

    GENERIC_TERMS = {"color", "colour", "flavor", "flavour", "powder", "extract", "meal", "starch", "seasoning", "regulator", "acid", "contains", "ingredient", "ingredients", "food", "mix"}

    for item_dict in ingredients:
        ingredient_clean = item_dict["name"].strip().lower()

        if ingredient_clean in GENERIC_TERMS or len(ingredient_clean) <= 2:
            continue

        index = item_dict["position"]
        value = item_dict.get("value") # Quantity (%, g, mg)
        unit = item_dict.get("unit")

        # --- DYNAMIC WEIGHTAGE LOGIC ---
        # Case 1: Agar % ma quantity chhe (e.g., 40%)
        if unit == "%" and value is not None:
            weightage = value / 100.0
            
        # Case 2: Agar grams (g) chhe, to total weight khabar nathi, etle position assumption lo
        else:
            weightage = POSITION_WEIGHTS[min(index, 3)]
            # Bachela ingredients mate 10% na chunk ma vanteru
            if index >= 4:
                weightage = 0.05 

        total_calculated_weight += weightage

        # --- FUZZY MATCHING ---
        if len(ingredient_clean) <= 4: threshold = 96
        elif len(ingredient_clean) <= 8: threshold = 90
        elif len(ingredient_clean) <= 15: threshold = 86
        else: threshold = 82

        match = process.extractOne(ingredient_clean, DB_KEYS, scorer=fuzz.WRatio)

        if match and match[1] >= threshold:
            matched_key = match[0]
            data = DB[matched_key]
            category = data.get("category", "neutral")
            is_natural = data.get("is_natural", False)

            # --- SCORE CALCULATION ---
            if category == "good":
                good_value = data.get("value", 0.5) # 0 to +1
                impact = good_value * weightage
                goodness_impact += impact
                if is_natural: total_real_weight += weightage
                
                matched.append({
                    "ingredient": f"{matched_key} (OCR: '{ingredient_clean}')",
                    "category": "good",
                    "weightage": f"{round(weightage*100, 1)}%",
                    "reason": data.get("reason", "Good ingredient.")
                })

            elif category == "harmful":
                severity = data.get("severity", 1) # 1 to 5
                impact = severity * weightage
                harmness_impact += impact
                goodness_impact -= impact # Harmful vasu Goodness pan ochu karshe
                
                # Red Flag Logic: Severity 4+ & Weightage 10% karta vadhare
                if severity >= 4 and weightage >= 0.10:
                    risk_alerts.append(f"⚠️ High amount of harmful {matched_key} detected!")

                matched.append({
                    "ingredient": f"{matched_key} (OCR: '{ingredient_clean}')",
                    "category": "harmful",
                    "weightage": f"{round(weightage*100, 1)}%",
                    "reason": data.get("reason", "Harmful ingredient.")
                })

            else: # Neutral
                if is_natural: total_real_weight += weightage
                matched.append({
                    "ingredient": matched_key,
                    "category": "neutral",
                    "weightage": f"{round(weightage*100, 1)}%",
                    "reason": data.get("reason", "Neutral base.")
                })
        else:
            unknown.append(ingredient_clean)

    # --- FINAL SCORE CALCULATIONS ---
    
    # 1. Realness Score (Ketlo Asli chhe?)
    realness_score = (total_real_weight / total_calculated_weight * 100) if total_calculated_weight > 0 else 0
    realness_score = max(0, min(round(realness_score), 100))

    # 2. Goodness Score (Ketlu Healthy chhe?) - Baseline 50 rakhyu chhe
    # Max goodness_impact 1.0 thaay (100%). To 50 + (impact * 50)
    goodness_score = 50 + (goodness_impact * 50)
    goodness_score = max(0, min(round(goodness_score), 100))

    # 3. Harmness Score (Ketlu Nuksan dayak chhe?) 
    # Max harmness_impact 5 thaay (100%). To (impact / 5) * 100
    harmness_score = (harmness_impact / 5.0) * 100 if harmness_impact > 0 else 0
    harmness_score = max(0, min(round(harmness_score), 100))

    # Unknown ingredients nu penalty (clutter)
    valid_unknown = [u for u in unknown if len(u) > 2 and not u.isdigit()]
    if len(valid_unknown) > 2:
        harmness_score += len(valid_unknown) * 3
        goodness_score -= len(valid_unknown) * 3
        
    goodness_score = max(0, min(goodness_score, 100))
    harmness_score = max(0, min(harmness_score, 100))

    # Final Color Coding (Goodness Score pramane)
    if goodness_score <= 40: color = "Red"
    elif goodness_score <= 70: color = "Yellow"
    else: color = "Green"

    return {
        "goodness_score": goodness_score,
        "harmness_score": harmness_score,
        "realness_score": realness_score,
        "color": color,
        "risk_alerts": risk_alerts,
        "matched_ingredients": matched,
        "unknown_ingredients": valid_unknown
    }
