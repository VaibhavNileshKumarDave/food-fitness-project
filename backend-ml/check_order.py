import joblib

# Note: Adjust the path if your model is inside a 'models/' directory
model = joblib.load('models/workout_classifier.pkl') 

print("\n--- COPY THIS EXACT LIST ---")
print(list(model.feature_names_in_))
print("----------------------------\n")