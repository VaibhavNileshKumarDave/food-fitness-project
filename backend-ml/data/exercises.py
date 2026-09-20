import pandas as pd
import numpy as np

# Load original data
df = pd.read_csv("gym_members_exercise_tracking.csv")

# 1. Sample 5000 records
np.random.seed(42) # For reproducibility
df_synthetic = df.sample(n=5000, replace=True).copy()

# 2. Add realistic variance (noise) to numeric columns
df_synthetic['Age'] = df_synthetic['Age'] + np.random.randint(-3, 4, size=5000)
df_synthetic['Age'] = df_synthetic['Age'].clip(lower=16) 

df_synthetic['Weight (kg)'] = df_synthetic['Weight (kg)'] + np.random.normal(0, 2.0, 5000)
df_synthetic['Height (m)'] = df_synthetic['Height (m)'] + np.random.normal(0, 0.02, 5000)

df_synthetic['Session_Duration (hours)'] = df_synthetic['Session_Duration (hours)'] + np.random.normal(0, 0.1, 5000)
df_synthetic['Session_Duration (hours)'] = df_synthetic['Session_Duration (hours)'].clip(lower=0.3, upper=3.0)

df_synthetic['Calories_Burned'] = df_synthetic['Calories_Burned'] + np.random.normal(0, 30, 5000)
df_synthetic['Calories_Burned'] = df_synthetic['Calories_Burned'].clip(lower=100)

# 3. Transform to target schema
df_synthetic['Height_cm'] = (df_synthetic['Height (m)'] * 100).round(1)
df_synthetic['Weight_kg'] = df_synthetic['Weight (kg)'].round(1)
df_synthetic['BMI'] = (df_synthetic['Weight_kg'] / ((df_synthetic['Height_cm'] / 100) ** 2)).round(2)
df_synthetic['Duration_Minutes'] = (df_synthetic['Session_Duration (hours)'] * 60).astype(int)

# 4. Generate new Categorical Columns
def assign_goal(wt):
    if wt == 'Strength': return np.random.choice(['Muscle Gain', 'Maintenance'])
    if wt == 'Cardio': return np.random.choice(['Weight Loss', 'Endurance'])
    if wt == 'Yoga': return np.random.choice(['Flexibility', 'Maintenance'])
    if wt == 'HIIT': return np.random.choice(['Weight Loss', 'Muscle Gain'])
    return 'Maintenance'
df_synthetic['Fitness_Goal'] = df_synthetic['Workout_Type'].apply(assign_goal)

def assign_activity(freq):
    if freq <= 2: return 'Sedentary'
    elif freq == 3: return 'Lightly Active'
    elif freq == 4: return 'Active'
    else: return 'Very Active'
df_synthetic['Activity_Level'] = df_synthetic['Workout_Frequency (days/week)'].apply(assign_activity)

df_synthetic['Cal_per_min'] = df_synthetic['Calories_Burned'] / df_synthetic['Duration_Minutes']
def assign_intensity(cpm):
    if cpm < 8: return 'Low'
    elif cpm < 13: return 'Medium'
    else: return 'High'
df_synthetic['Intensity'] = df_synthetic['Cal_per_min'].apply(assign_intensity)

df_synthetic['Medical_Condition'] = np.random.choice(
    ['None', 'Asthma', 'Joint Pain', 'Hypertension', 'Diabetes'], 
    size=5000, 
    p=[0.7, 0.1, 0.08, 0.07, 0.05] 
)

# 5. Rename & keep target columns
final_cols = {
    'Age': 'Age',
    'Gender': 'Gender',
    'Height_cm': 'Height_cm',
    'Weight_kg': 'Weight_kg',
    'BMI': 'BMI',
    'Fitness_Goal': 'Fitness_Goal',
    'Activity_Level': 'Activity_Level',
    'Experience_Level': 'Experience_Level',
    'Medical_Condition': 'Medical_Condition',
    'Duration_Minutes': 'Duration_Minutes',
    'Intensity': 'Intensity',
    'Workout_Frequency (days/week)': 'Frequency_Per_Week',
    'Workout_Type': 'Workout_Type',
    'Calories_Burned': 'Calories_Burned'
}

df_final = df_synthetic[list(final_cols.keys())].rename(columns=final_cols)
df_final['Calories_Burned'] = df_final['Calories_Burned'].round(2)

# 6. Save the final dataset
df_final.to_csv("custom_gym_dataset_5000.csv", index=False)
print("Dataset successfully generated and saved as 'custom_gym_dataset_5000.csv'!")