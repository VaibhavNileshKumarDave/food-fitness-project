# -----------------------------
# Global Constants
# -----------------------------
GOAL_WEIGHT_LOSS = "Weight Loss"
GOAL_WEIGHT_GAIN = "Weight Gain"
GOAL_MAINTAIN = "Maintain"


def validate_user_profile(profile):
    """
    Validates that the provided profile contains the minimum required fields,
    correct data types, and realistic physical bounds before processing.
    """
    required_keys = ["age", "gender", "height_cm", "weight_kg"]
    
    for key in required_keys:
        if key not in profile:
            raise ValueError(f"Missing required profile field: '{key}'")
            
    age = profile["age"]
    if not isinstance(age, (int, float)) or not (0 < age <= 120):
        raise ValueError("Age must be between 1 and 120.")
        
    height = profile["height_cm"]
    if not isinstance(height, (int, float)) or not (50 <= height <= 300):
        raise ValueError("Height must be between 50 cm and 300 cm.")
        
    weight = profile["weight_kg"]
    if not isinstance(weight, (int, float)) or not (10 <= weight <= 500):
        raise ValueError("Weight must be between 10 kg and 500 kg.")
        
    if str(profile["gender"]).lower() not in ["male", "female", "other"]:
        raise ValueError("Gender must be 'Male', 'Female', or 'Other'.")

    return True


def get_bmi_category(bmi):
    """
    Categorizes the BMI score into standard health classifications.
    """
    if bmi < 18.5:
        return "Underweight"
    elif bmi < 25.0:
        return "Normal weight"
    elif bmi < 30.0:
        return "Overweight"
    else:
        return "Obese"


def calculate_bmi(profile):
    """
    Calculates Body Mass Index (BMI).
    """
    height_m = profile["height_cm"] / 100.0
    weight_kg = profile["weight_kg"]
    
    bmi = weight_kg / (height_m ** 2)
    return round(bmi, 1)


def calculate_daily_calories(profile):
    """
    Calculates the Total Daily Energy Expenditure (TDEE) and adjusts based on the user's goal.
    Uses the Mifflin-St Jeor Equation with sensible safety bounds.
    """
    weight = profile["weight_kg"]
    height = profile["height_cm"]
    age = profile["age"]
    gender = profile["gender"].lower()

    # 1. Calculate Basal Metabolic Rate (BMR)
    if gender == "male":
        bmr = (10 * weight) + (6.25 * height) - (5 * age) + 5
    elif gender == "female":
        bmr = (10 * weight) + (6.25 * height) - (5 * age) - 161
    else:
        # Average baseline for 'Other'
        bmr = (10 * weight) + (6.25 * height) - (5 * age) - 78

    # 2. Apply Activity Multiplier
    activity_multipliers = {
        "sedentary": 1.2,       # Little or no exercise
        "light": 1.375,         # Light exercise 1-3 days/week
        "moderate": 1.55,       # Moderate exercise 3-5 days/week
        "active": 1.725,        # Heavy exercise 6-7 days/week
        "very active": 1.9      # Very heavy exercise, physical job
    }
    
    activity_level = profile.get("activity_level", "Moderate").lower()
    multiplier = activity_multipliers.get(activity_level, 1.55)
    
    tdee = bmr * multiplier

    # 3. Adjust for User Goals (Using Constants)
    goal = profile.get("goal", GOAL_MAINTAIN).title()
    
    if goal == GOAL_WEIGHT_LOSS:
        target = tdee - 500  # Caloric deficit
    elif goal == GOAL_WEIGHT_GAIN:
        target = tdee + 500  # Caloric surplus
    else:
        target = tdee        # Maintenance

    # 4. Apply Safety Bounds (1200 min, 5000 max)
    target = max(1200, min(target, 5000))

    return int(round(target))


def normalize_user_profile(profile):
    """
    Fills in missing keys with sensible defaults and standardizes string formats.
    Returns a clean, complete dictionary guaranteed to work with all AI modules.
    """
    # 1. Enforce Validation automatically
    validate_user_profile(profile)

    normalized = profile.copy()

    # 2. Standardize required fields
    normalized["gender"] = str(normalized.get("gender", "Other")).title()
    normalized["age"] = float(normalized["age"])
    normalized["height_cm"] = float(normalized["height_cm"])
    normalized["weight_kg"] = float(normalized["weight_kg"])

    # 3. Provide defaults for optional fields (Using Constant fallback for goal)
    normalized["goal"] = str(normalized.get("goal", GOAL_MAINTAIN)).title()
    normalized["activity_level"] = str(normalized.get("activity_level", "Moderate")).title()
    normalized["diet"] = str(normalized.get("diet", "None")).title()
    normalized["exercise_level"] = str(normalized.get("exercise_level", "Beginner")).title()
    
    # 4. Ensure lists are actually lists and standardized
    normalized["medical_conditions"] = [
        str(cond).strip().title() for cond in normalized.get("medical_conditions", [])
    ]
    normalized["allergies"] = [
        str(allergy).strip().title() for allergy in normalized.get("allergies", [])
    ]

    # 5. Calculate derived values
    if "bmi" not in normalized:
        normalized["bmi"] = calculate_bmi(normalized)
        
    if "bmi_category" not in normalized:
        normalized["bmi_category"] = get_bmi_category(normalized["bmi"])
        
    if "daily_calorie_target" not in normalized:
        normalized["daily_calorie_target"] = calculate_daily_calories(normalized)

    return normalized