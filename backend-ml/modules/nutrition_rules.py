from modules.user_profile import (
    GOAL_WEIGHT_LOSS,
    GOAL_WEIGHT_GAIN,
    GOAL_MAINTAIN,
)

# -----------------------------
# Goal Rules
# -----------------------------
def is_weight_loss(profile):
    return profile.get("goal") == GOAL_WEIGHT_LOSS

def is_weight_gain(profile):
    return profile.get("goal") == GOAL_WEIGHT_GAIN

def is_maintenance(profile):
    return profile.get("goal") == GOAL_MAINTAIN

# -----------------------------
# Medical Rules
# -----------------------------
def is_diabetic(profile):
    conditions = [cond.lower() for cond in profile.get("medical_conditions", [])]
    return any("diabet" in cond or "insulin" in cond for cond in conditions)

def is_hypertension(profile):
    conditions = [cond.lower() for cond in profile.get("medical_conditions", [])]
    hypertension_terms = ["hypertension", "high blood pressure", "hbp", "blood pressure"]
    return any(term in cond for cond in conditions for term in hypertension_terms)

# -----------------------------
# Diet Rules
# -----------------------------
def is_high_protein(profile):
    diet = str(profile.get("diet", "")).lower()
    # Implicitly high protein if the user is bulking/gaining weight
    return "protein" in diet or is_weight_gain(profile)

def is_vegetarian(profile):
    diet = str(profile.get("diet", "")).lower()
    # A vegan is inherently following a vegetarian diet as well
    return "vegetarian" in diet or "vegan" in diet

def is_vegan(profile):
    diet = str(profile.get("diet", "")).lower()
    return "vegan" in diet

def has_allergy(profile, allergy_name):
    """
    Checks if a specific allergy exists in the user's profile.
    Usage: has_allergy(profile, "Peanut")
    """
    allergies = [allergy.lower() for allergy in profile.get("allergies", [])]
    return allergy_name.lower() in allergies

# -----------------------------
# BMI Rules
# -----------------------------
def is_obese(profile):
    return profile.get("bmi_category") == "Obese"

def is_overweight(profile):
    return profile.get("bmi_category") == "Overweight"

def is_underweight(profile):
    return profile.get("bmi_category") == "Underweight"

# Your project is about food health.

# I'd eventually include

# is_heart_patient(profile)

# is_high_cholesterol(profile)

# is_kidney_patient(profile)

# is_gluten_sensitive(profile)

# is_lactose_intolerant(profile)

# These will greatly improve recommendation quality.

# 3. BMI Helpers

# You currently have

# is_obese()

# is_overweight()

# is_underweight()

# I'd also add

# is_normal_weight()

# It's useful later.

# 4. Age Rules

# Exercise recommendations will need

# is_child(profile)

# is_teen(profile)

# is_adult(profile)

# is_senior(profile)

# Example

# Age > 60

# ↓

# Avoid intense HIIT

# 5. Activity Rules

# Later you'll probably want

# is_sedentary(profile)

# is_active(profile)

# is_very_active(profile)

# Very useful.