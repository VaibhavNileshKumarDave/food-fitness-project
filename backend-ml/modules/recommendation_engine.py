from modules.workout_predictor import WorkoutPredictor
from modules.calorie_predictor import CaloriePredictor
import pandas as pd

class RecommendationEngine:
    def __init__(self):
        self.workout_predictor = WorkoutPredictor()
        self.calorie_predictor = CaloriePredictor()

    def generate_explanation(self, raw_data, preprocessed_df, top_workout, top_confidence):
        """Generates the rich Priority 3 reasoning."""
        goal = raw_data.get('Fitness_Goal', 'Unknown')
        bmi = preprocessed_df['BMI'].iloc[0]
        activity = raw_data.get('Activity_Level', 'Unknown')
        
        # Priority 3 specific formatting
        reasons = [
            f"{goal} goal",
            f"BMI = {bmi}",
            f"Activity Level = {activity}",
            f"Confidence = {top_confidence}%"
        ]
        
        # Keep a piece of your original rule-based logic for extra insight!
        if top_workout == 'Cardio' and goal == 'Weight Loss':
            reasons.append("Aligns with Weight Loss goal.")
        elif top_workout == 'Strength' and goal == 'Muscle Gain':
            reasons.append("Directly builds muscle mass.")
        elif top_workout == 'HIIT' and goal == 'Weight Loss':
            reasons.append("Maximum calorie burn in minimum time.")
        elif top_workout == 'Yoga' and goal == 'Flexibility':
            reasons.append("Focuses on core strength and flexibility.")
            
        return reasons

    def get_recommendation(self, X_processed, raw_data):
        try:
            # 1. Get predictions and probabilities from the classifier
            probabilities = self.workout_predictor.model.predict_proba(X_processed)[0]
            classes = self.workout_predictor.model.classes_
            
            # 2. Build the all_predictions list
            all_predictions = []
            for workout_class, prob in zip(classes, probabilities):
                all_predictions.append({
                    "workout": workout_class,
                    "confidence": round(prob * 100, 1)
                })
            
            # Sort by confidence (highest first)
            all_predictions = sorted(all_predictions, key=lambda x: x["confidence"], reverse=True)
            
            top_workout = all_predictions[0]["workout"]
            top_confidence = all_predictions[0]["confidence"]
            
            # 3. Get Calorie Prediction (THE FIX)
            # Create a copy so we don't mess up the original DataFrame
            X_cal = X_processed.copy()
            
            # Initialize the workout type columns to 0
            X_cal['Workout_Type_HIIT'] = 0
            X_cal['Workout_Type_Strength'] = 0
            X_cal['Workout_Type_Yoga'] = 0
            
            # Set the predicted workout column to 1 (If it's Cardio, they all stay 0)
            target_col = f"Workout_Type_{top_workout}"
            if target_col in X_cal.columns:
                X_cal[target_col] = 1
                
            # Now the DataFrame perfectly matches what the regressor expects!
            estimated_calories = self.calorie_predictor.model.predict(X_cal)[0]
            
            # 4. Build Rich Explanations using the separate function
            reasons = self.generate_explanation(raw_data, X_processed, top_workout, top_confidence)
            
            # 5. Return the newly formatted dictionary
            return {
                "recommended_workout": top_workout,
                "all_predictions": all_predictions,
                "estimated_calories": int(round(estimated_calories, 0)),
                "reason": reasons
            }
            
        except Exception as e:
            import traceback
            # Added traceback to terminal for easier debugging if it fails again
            print(traceback.format_exc()) 
            return {"error": f"Failed to generate recommendation: {str(e)}"}