import json
import os
from functools import lru_cache
from modules import nutrition_rules, user_profile

# -----------------------------
# Configuration & Loading
# -----------------------------
DB_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "exercises.json")

@lru_cache(maxsize=1)
def load_exercise_database():
    """
    Reads, validates, and caches the JSON exercise database.
    Raises helpful errors if the file is missing or corrupted.
    """
    if not os.path.exists(DB_PATH):
        raise FileNotFoundError(
            f"Exercise database not found at {DB_PATH}. Please ensure exercises.json exists."
        )
        
    try:
        with open(DB_PATH, "r", encoding="utf-8") as file:
            return json.load(file)
    except json.JSONDecodeError as e:
        raise ValueError(f"Failed to parse exercises.json. Invalid JSON format: {e}")

# -----------------------------
# Pipeline Step 1: Base Plan
# -----------------------------
def _select_goal_plan(profile, exercise_db):
    """
    Selects the base exercise plan, focus, frequency, and routines based purely on the user's goal.
    """
    goals_db = exercise_db.get("goals", {})
    
    if nutrition_rules.is_weight_loss(profile):
        goal_key = user_profile.GOAL_WEIGHT_LOSS
    elif nutrition_rules.is_weight_gain(profile):
        goal_key = user_profile.GOAL_WEIGHT_GAIN
    else:
        goal_key = user_profile.GOAL_MAINTAIN

    base_plan = goals_db.get(goal_key, {})
    
    # Extract the necessary base fields
    return {
        "goal": goal_key,
        "focus": base_plan.get("focus", "General Fitness"),
        "frequency": base_plan.get("frequency", {}).get("days_per_week", "3 days/week"),
        "routines": base_plan.get("routines", [])
    }

# -----------------------------
# Pipeline Step 2: Medical Rules
# -----------------------------
def _apply_medical_modifications(profile, exercise_db):
    """
    Appends safety advice based on medical conditions. Does not alter routines.
    """
    modifications = []
    medical_mods_db = exercise_db.get("modifications", {}).get("medical", {})
    
    if nutrition_rules.is_hypertension(profile):
        modifications.extend(medical_mods_db.get("hypertension", []))
        
    if nutrition_rules.is_diabetic(profile):
        modifications.extend(medical_mods_db.get("diabetes", []))
        
    return modifications

# -----------------------------
# Pipeline Step 3: BMI Rules
# -----------------------------
def _apply_bmi_modifications(profile, exercise_db):
    """
    Appends specific workout modifications based on the user's BMI category.
    """
    modifications = []
    bmi_mods_db = exercise_db.get("modifications", {}).get("bmi", {})
    
    if nutrition_rules.is_obese(profile):
        modifications.extend(bmi_mods_db.get("Obese", []))
    elif nutrition_rules.is_underweight(profile):
        modifications.extend(bmi_mods_db.get("Underweight", []))
        
    return modifications

# -----------------------------
# Pipeline Step 4: Experience Notes
# -----------------------------
def _apply_experience_notes(profile, exercise_db):
    """
    Retrieves execution advice based on the user's reported fitness experience level.
    """
    level = str(profile.get("exercise_level", "Beginner")).title()
    intensity_notes_db = exercise_db.get("intensity_notes", {})
    
    return intensity_notes_db.get(level, "Focus on form, consistency, and a safe progression.")

# -----------------------------
# Pipeline Step 5: General Tips
# -----------------------------
def _build_general_tips(exercise_db):
    """
    Retrieves static, universal advice applicable to all users.
    """
    return exercise_db.get("safety_notes", {}).get("general", [
        "Warm up before exercise.",
        "Stay hydrated.",
        "Sleep 7–9 hours for optimal recovery."
    ])

# -----------------------------
# Final Engine Integration
# -----------------------------
def recommend_exercises(profile):
    """
    The main recommendation pipeline. 
    Flows through goals, medical rules, BMI rules, experience notes, and general tips.
    """
    # 1. Normalize the incoming profile to ensure consistency
    clean_profile = user_profile.normalize_user_profile(profile)
    
    # 2. Load the JSON Data
    exercise_db = load_exercise_database()
    
    # 3. Pipeline Execution
    base_plan = _select_goal_plan(clean_profile, exercise_db)
    
    medical_mods = _apply_medical_modifications(clean_profile, exercise_db)
    bmi_mods = _apply_bmi_modifications(clean_profile, exercise_db)
    
    experience_note = _apply_experience_notes(clean_profile, exercise_db)
    general_tips = _build_general_tips(exercise_db)
    
    # 4. Construct Final Output Structure
    return {
        "goal": base_plan["goal"],
        "focus": base_plan["focus"],
        "frequency": base_plan["frequency"],
        "routines": base_plan["routines"],
        "modifications": medical_mods + bmi_mods,
        "experience_note": experience_note,
        "general_tips": general_tips
    }

# Small Improvements

# These aren't bugs—they're polish.

# 1. Deduplicate Modifications

# Currently

# medical_mods + bmi_mods

# If two rules add

# Stay hydrated

# it appears twice.

# I'd add

# def _deduplicate(items):
#     ...

# Exactly like your product recommender.

# 2. Calories

# You calculate

# daily_calorie_target

# but don't use it yet.

# Future idea:

# if calories < 1800:

# ↓

# Avoid excessive cardio.

# Very useful.

# 3. Activity Level

# Right now

# activity_level

# is ignored.

# Example

# Sedentary

# ↓

# Walking

# Active

# ↓

# Running

# Eventually include it.

# 4. Age

# Age is another unused field.

# Example

# Senior

# ↓

# Balance exercises

# Teen

# ↓

# Strength training

# Future enhancement.

# 5. Equipment

# If your JSON contains

# {
# "equipment":"Gym"
# }

# you can later filter

# Home

# ↓

# Only bodyweight

# Gym

# ↓

# Everything
# 6. Estimated Calories

# Your JSON now supports

# 250-350 kcal

# I'd expose it directly in the output.

# Users appreciate that information.

# Missing Feature

# This is the only thing I would actually add before calling this module complete.

# Currently you return

# goal

# focus

# frequency

# routines

# I'd also include

# daily_calorie_target

# bmi

# bmi_category

# Example

# return {

# ...

# "bmi": clean_profile["bmi"],

# "bmi_category": clean_profile["bmi_category"],

# "daily_calorie_target": clean_profile["daily_calorie_target"]

# }

# Why?

# Because the frontend can immediately display:

# BMI

# 27.4

# (Overweight)

# ↓

# Daily Calories

# 2200 kcal

# ↓

# Exercise Plan

# without recalculating anything.

# It's useful information that's already available.

# Performance

# Everything here is

# O(1)

# except tiny list concatenations.

# Very efficient.