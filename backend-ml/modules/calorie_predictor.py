import joblib
import os
import pandas as pd

class CaloriePredictor:
    def __init__(self, model_path=None):
        # Dynamically build the absolute path if none is provided
        if model_path is None:
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(base_dir, '..', 'models', 'calorie_regressor.pkl')
            
        try:
            self.model = joblib.load(model_path)
        except Exception as e:
            # In a full production app, this would be a logger.error() instead of print
            print(f"Error loading regressor from {model_path}: {e}")
            self.model = None

    def predict_calories(self, X):
        """Returns the estimated calories burned."""
        if self.model is None:
            return 0
        
        pred = self.model.predict(X)[0]
        return int(round(pred)) # Return as integer for cleaner UI