import json
import os
from rapidfuzz import process, fuzz


def load_ingredients_db(json_path="data/ingredients_db.json"):
    """
    Load the ingredients database from JSON safely.
    Called fresh on every analysis so newly-added ingredients take effect
    immediately (no server restart needed).
    """

    # Defensive check to give you a clear warning if the folder/file is missing
    if not os.path.exists(json_path):
        raise FileNotFoundError(
            f"Database file not found at '{json_path}'. "
            f"Please ensure your directory layout contains a 'data' folder with 'ingredients_db.json'."
        )

    with open(json_path, "r", encoding="utf-8") as file:
        return json.load(file)

# Loaded lazily inside calculate_score() so the DB can be hot-reloaded.

def calculate_score(ingredients):
    """
    Calculate food health score based on position-weighted penalties 
    and fuzzy string matching.

    Args:
        ingredients (list): Cleaned ingredient list from text_cleaner.py

    Returns:
        dict: Final score and evaluation matrix matching app.py expectations.
    """
    # Load your local JSON master list (fresh each call → hot-reload support)
    DB = load_ingredients_db()
    DB_KEYS = list(DB.keys())

    # Redesign Rule 1: Always start fresh at 100 points
    base_score = 100

    matched = []
    unknown = []

    bonus_score = 0

    GENERIC_TERMS = {
        "color",
        "colour",
        "flavor",
        "flavour",
        "powder",
        "extract",
        "meal",
        "starch",
        "seasoning",
        "regulator",
        "regulators",
        "acid",
        "contains",
        "ingredient",
        "ingredients",
        "food",
        "mix"
    }

    # Loop through every parsed ingredient tracking its index position
    # Loop through every parsed ingredient dictionary
    for item_dict in ingredients:
        ingredient_clean = item_dict["name"]

        ingredient_clean = ingredient_clean.strip().lower()

        if ingredient_clean in GENERIC_TERMS:
            continue

        index = item_dict["position"]
        # Note: item_dict["value"] and item_dict["unit"] are available here 
        # if you want to write advanced volume-based penalty rules later!
        
        if not ingredient_clean:
            continue

        if len(ingredient_clean) <= 4:
            threshold = 96
        elif len(ingredient_clean) <= 8:
            threshold = 90
        elif len(ingredient_clean) <= 15:
            threshold = 86
        else:
            threshold = 82

        match = process.extractOne(
            ingredient_clean,
            DB_KEYS,
            scorer=fuzz.WRatio
        )

        # 75% match threshold filters out completely unrelated messy words
        if match and match[1] >= threshold:
            matched_key = match[0]
            data = DB[matched_key]
            category = data.get("category", "neutral")
            
            # Redesign Rule 2: Only subtract penalties for harmful and neutral items
            if category in ["harmful", "neutral", "warning"]:
                base_penalty = data.get("penalty", 0)
                
                # Redesign Rule 3: Dynamic weight multipliers based on packaging placement
                if index == 0:
                    multiplier = 2.0  # Dominant ingredient gets double penalty
                elif index == 1:
                    multiplier = 1.7
                elif index == 2:
                    multiplier = 1.4
                else:
                    multiplier = 1.0  # Safe/trace volumes further down the list
                
                final_penalty = base_penalty * multiplier
                base_score -= final_penalty

                # Build logging explanation strings for backend tracking
                reason_msg = data.get("reason", "Processed ingredient classification.")
                position_note = f" [Index {index}: {multiplier}x Penalty Applied]"
                
                matched.append({
                    "ingredient": f"{matched_key} (OCR Match: '{ingredient_clean}')",
                    "category": category,
                    "reason": f"{reason_msg}{position_note}"
                })
            else:
                bonus = data.get("bonus", 0)

                # Cap total bonus at 12 points
                if bonus_score < 12:
                    add = min(bonus, 12 - bonus_score)
                    bonus_score += add
                    base_score += add

                # Good ingredients are logged but don't modify the score
                matched.append({
                    "ingredient": matched_key,
                    "category": "good",
                    "reason": data.get("reason", "Beneficial compound.")
                })
        else:
            # Missing from database or completely unrecognizable string sequence
            unknown.append(ingredient_clean)

    # Redesign Rule 5: Apply minor deductions if there are too many unknown elements
    valid_unknown = [
        u for u in unknown
        if len(u) > 2 and not u.isdigit()
    ]

    # Note: AI classification of unrecognized ingredients is handled by the
    # Node bridge (backend-bridge/services/gemini.service.ts). When the user
    # clicks "Add with AI", the bridge classifies + writes to this DB, then
    # re-analyzes — so newly learned items get picked up here on hot-reload.

    if len(valid_unknown) > 2:
        # Deduct 3 points for every unidentifiable chemical item over the threshold
        unknown_clutter_penalty = min(len(valid_unknown)*3, 20)
        base_score -= unknown_clutter_penalty
        
        # Add notification note inside the matched array so app.py outputs it cleanly
        matched.append({
            "ingredient": "SYSTEM ALERT: Unrecognized Ingredients",
            "category": "risk factor",
            "reason": f"Deducted -{unknown_clutter_penalty} points due to high amount of unrecognizable ingredients."
        })

    # Guardrails: Clamp final calculated metrics between absolute 0 and 100 bounds
    base_score = max(0, min(round(base_score), 100))

    # Redesign Rule 6: Maintain exact classic color scheme mapping
    if base_score <= 40:
        color = "Red"
    elif base_score <= 70:
        color = "Yellow"
    else:
        color = "Green"

    return {
        "score": base_score,
        "color": color,
        "matched_ingredients": matched,
        "unknown_ingredients": valid_unknown
    }