import os
import joblib
import pandas as pd
import numpy as np

class WorkoutPredictor:
    def __init__(self, model_path=None):
        # Dynamically build the absolute path if none is provided
        if model_path is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(base_dir, '..', 'models', 'workout_classifier.pkl')
            
        try:
            self.model = joblib.load(model_path)
            self.classes = self.model.classes_
        except Exception as e:
            print(f"Error loading classifier from {model_path}: {e}")
            self.model = None

    def predict_probabilities(self, X):
        """Returns a sorted list of workouts with their confidence scores."""
        if self.model is None:
            return []

        # Get raw probabilities
        probs = self.model.predict_proba(X)[0]
        
        # Combine class names with their probabilities
        workout_probs = list(zip(self.classes, probs))
        
        # Sort descending by probability
        workout_probs.sort(key=lambda x: x[1], reverse=True)
        
        # Format as list of dictionaries
        return [
            {
                "workout": w, 
                "raw_confidence": p, 
                "display_confidence": round(p * 100, 1)
            } 
            for w, p in workout_probs
        ]