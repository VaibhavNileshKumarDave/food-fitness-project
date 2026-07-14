import json
from modules.product_recommender import recommend_products 

def run_test():
    # 1. Setup a test product that matches the "chips" keywords
    product_data = {
        "product_name": "Spicy Corn Chips",
        "score": 45, # A low score should return up to 5 alternatives
        "matched_ingredients": [
            {"ingredient": "corn grits"},
            {"ingredient": "palm oil"},
            {"ingredient": "seasoning"}
        ]
    }

    # 2. Setup a complex user profile to test multiple recommendation branches
    user_profile_data = {
        "goal": "Weight Loss",
        "diet": "Vegetarian",
        "medical_conditions": ["Diabetes"]
    }

    print("Running recommendation engine...")
    print("-" * 30)

    # 3. Execute the function
    try:
        result = recommend_products(product_data, user_profile_data)
        
        # 4. Output the cleanly formatted JSON
        print(json.dumps(result, indent=4))
        
    except Exception as e:
        print(f"An error occurred during testing: {e}")

if __name__ == "__main__":
    run_test()