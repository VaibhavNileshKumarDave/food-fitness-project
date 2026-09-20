# NutriVision — Food Ingredient Health Analyzer

> @Om Upadhyay — Chapter 5: Data Dictionary

---

<<<<<<< HEAD
## 1. User Table (વપરાશકર્તા કોષ્ટક)

| Field | Type | Description |
|-------|------|-------------|
| `age` | Number (1–120) | ઉંમર |
| `gender` | String (`Male` / `Female` / `Other`) | લિંગ |
| `height_cm` | Number (50–300) | ઊંચાઈ (cm) |
| `weight_kg` | Number (10–500) | વજન (kg) |
| `goal` | String (`Weight Loss` / `Weight Gain` / `Maintain`) | ધ્યેય |
| `activity_level` | String (`Sedentary` / `Light` / `Moderate` / `Active` / `Very Active`) | પ્રવૃત્તિ સ્તર |
| `diet` | String (e.g., `Vegetarian`, `Vegan`, `None`) | આહાર પ્રકાર |
| `exercise_level` | String (`Beginner` / `Intermediate` / `Advanced`) | કસરત સ્તર |
| `medical_conditions` | String[] (e.g., `Diabetes`, `Hypertension`) | મેડિકલ કન્ડિશન્સ |
| `allergies` | String[] (e.g., `Peanut`, `Gluten`) | એલર્જી |
| `bmi` | Number (derived) | BMI = weight(kg) / height(m)² |
| `bmi_category` | String (derived: `Underweight` / `Normal weight` / `Overweight` / `Obese`) | BMI કેટેગરી |
| `daily_calorie_target` | Number (derived, 1200–5000) | દૈનિક કેલરી લક્ષ્ય (Mifflin-St Jeor) |
=======
## TL;DR

We have **three** separate parts:

1. **NutriVision-ui2** → the website the user sees (React + Vite).
2. **backend-bridge** → the middle server that connects everything (Bun + Hono + MongoDB). This is your "backend".
3. **backend-ml** → Python (Flask) AI engine: does OCR, cleans the text, and calculates the health score.

The flow is simple:
**UI → bridge → (Open Food Facts API + ML) → MongoDB → UI**.
>>>>>>> b4b3d4e61a80506a7c95ade2269e094ba52b6e57

---

## 2. Product Table (પ્રોડક્ટ કોષ્ટક) — MongoDB `products` collection

### Top-level Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `barcode` | String | No (sparse index) | પ્રોડક્ટ બારકોડ |
| `name` | String (1–300 chars) | **Yes** | પ્રોડક્ટનું નામ |
| `brand` | String | No | બ્રાન્ડ નામ |
| `category` | String | No | કેટેગરી (e.g., "Biscuits", "Chips") |
| `imageUrl` | String | No | પ્રોડક્ટ ફોટો URL |
| `source` | Enum: `barcode` / `search` / `manual_ocr` / `manual_text` | **Yes** | કેવી રીતે ઉમેર્યું |
| `extractedText` | String | No | કાચો ઘટક ટેક્સ્ટ |
| `structuredIngredients` | `IStructuredIngredient[]` | **Yes** (default: []) | પાર્સ કરેલ ઘટકો |
| `analysis` | `IAnalysisData` | **Yes** | ML analysis |
| `scores` | `IScoreBreakdown` | **Yes** | સ્કોર બ્રેકડાઉન |
| `verdict` | `IVerdict` | **Yes** | ચુકાદો (Excellent → Avoid) |
| `nutriments` | `INutriment` | No | ન્યુટ્રિશન વેલ્યુ (per 100g) |
| `nutriscoreGrade` | String (a/b/c/d/e) | No | Nutri-Score ગ્રેડ |
| `servingSize` | String | No | સર્વિંગ સાઇઝ |
| `allergens` | String[] | No | એલર્જન લિસ્ટ |
| `novaGroup` | Number (1–4) | No | NOVA ફૂડ પ્રોસેસિંગ ગ્રુપ |
| `nutriscoreScore` | Number (0–100) | No | Nutri-Score ન્યુમેરિક |
| `alternatives` | `IAlternative[]` | No | હેલ્ધી અલ્ટરનેટિવ્સ |
| `timesScanned` | Number (default: 1) | **Yes** | કેટલી વાર સ્કેન થયું |
| `lastScannedAt` | Date | **Yes** | છેલ્લું સ્કેન |
| `createdAt` / `updatedAt` | Date | Auto | ટાઇમસ્ટેમ્પ |

### Sub-document: IStructuredIngredient

| Field | Type | Description |
|-------|------|-------------|
| `name` | String (lowercase, trim) | ઘટકનું નામ |
| `position` | Number (min: 0) | લિસ્ટમાં ક્રમ |
| `value` | Number (nullable, min: 0) | માત્રા (% / g / mg) |
| `unit` | Enum: `%` / `g` / `mg` | એકમ |

### Sub-document: IAnalysisData

| Field | Type | Description |
|-------|------|-------------|
| `color` | String (`Red` / `Yellow` / `Green`) | રંગ સંકેત |
| `matchedIngredients` | `IMatchedIngredient[]` | મેળ ખાતા ઘટકો |
| `score` | Number (0–100) | હેલ્થ સ્કોર |
| `unknownIngredients` | String[] | ન અજાણ્યા ઘટકો |

### Sub-document: IMatchedIngredient

| Field | Type | Description |
|-------|------|-------------|
| `category` | Enum: `good` / `neutral` / `warning` / `harmful` / `risk factor` | કેટેગરી |
| `ingredient` | String | ઘટકનું નામ |
| `reason` | String | શા માટે આ કેટેગરી |

### Sub-document: IScoreBreakdown

| Field | Type | Range | Description |
|-------|------|-------|-------------|
| `realness` | Number | 0–100 | રિયલનેસ સ્કોર |
| `goodness` | Number | 0–100 | ગુડનેસ સ્કોર |
| `harmness` | Number | 0–100 | હાર્મનેસ સ્કોર |
| `overall` | Number | 0–100 | ફાઇનલ સ્કોર |

### Sub-document: IVerdict

| Field | Type | Description |
|-------|------|-------------|
| `label` | Enum: `Excellent` / `Good` / `Moderate` / `Caution` / `Avoid` | ચુકાદો |
| `color` | String (hex) | રંગ કોડ |
| `emoji` | String (🟢🟢🟡🟠🔴) | ઇમોજી |
| `message` | String | માનવ-વાંચનીય સંદેશ |

### Sub-document: INutriment

| Field | Type | Description |
|-------|------|-------------|
| `energy_kcal_100g` | Number | કેલરી (per 100g) |
| `proteins_100g` | Number | પ્રોટીન |
| `carbohydrates_100g` | Number | કાર્બોહાઇડ્રેટ |
| `fat_100g` | Number | ચરબી |
| `saturated_fat_100g` | Number | સેચ્યુરેટેડ ચરબી |
| `sugars_100g` | Number | ખાંડ |
| `sodium_100g` | Number | સોડિયમ |
| `fiber_100g` | Number | ફાઇબર |

### Sub-document: IAlternative

| Field | Type | Description |
|-------|------|-------------|
| `name` | String | અલ્ટરનેટિવ નામ |
| `brand` | String (nullable) | બ્રાન્ડ |
| `score` | Number (0–100) | હેલ્થ સ્કોર |
| `reason` | String (nullable) | શા માટે સારું |
| `barcode` | String (nullable) | બારકોડ |
| `imageUrl` | String (nullable) | ફોટો |

### Verdict Mapping (Score → Verdict)

| Score Range | Verdict | Message |
|-------------|---------|---------|
| 75–100 | Excellent 🟢 | mostly real, natural ingredients! |
| 55–74 | Good 🟢 | Decent product with some minor concerns. |
| 40–54 | Moderate 🟡 | Mixed ingredients — consume in moderation. |
| 25–39 | Caution 🟠 | Contains harmful additives. Limit consumption. |
| 0–24 | Avoid 🔴 | Highly processed with harmful ingredients. Best avoided! |

### Scoring Algorithm (Health Score 0–100)

1. Start at **100** (base)
2. Fuzzy-match each ingredient against DB (rapidfuzz, threshold 82–96%)
3. Position-weighted penalty: pos0 ×2.0, pos1 ×1.7, pos2 ×1.4, rest ×1.0
4. Penalties for `harmful`, `warning`, `neutral` ingredients
5. Bonuses (max 12) for `good` ingredients
6. >2 unknown → −3 each (max −20)
7. Clamp to 0–100 → color: Red(0–40) / Yellow(41–70) / Green(71–100)

---

## 3. Ingredient Table (ઘટક કોષ્ટક) — `ingredients_db.json`

| Field | Type | Description |
|-------|------|-------------|
| `name` | String | ઘટકનું નામ (e.g., `palm oil`, `whole wheat flour`) |
| `category` | Enum: `good` / `neutral` / `warning` / `harmful` | કેટેગરી |
| `penalty` | Number (0–25) | પેનલ્ટી પોઇન્ટ્સ (harmful/warning માટે) |
| `bonus` | Number (0–12) | બોનસ પોઇન્ટ્સ (good માટે) |
| `reason` | String | શા માટે આ કેટેગરી |

**Examples:**

| Ingredient | Category | Penalty/Bonus | Reason |
|-----------|----------|---------------|--------|
| Water | good | +12 | Natural, essential |
| Whole Wheat Flour | good | +10 | High fiber, nutritious |
| Sugar | harmful | −25 | Empty calories, health risks |
| Palm Oil | harmful | −20 | High saturated fat |
| Salt | neutral | −5 | Essential but excess is harmful |
| Citric Acid | neutral | −3 | Safe preservative |
| Artificial Color | harmful | −20 | Potential health risks |

Total ingredients in DB: **1525+**

---

## 4. Recommendation Table (ભલામણ કોષ્ટક) — `recommendations.json`

### Category Structure

| Field | Type | Description |
|-------|------|-------------|
| `keywords` | String[] | પ્રોડક્ટ ઓળખવા માટે કીવર્ડ્સ |
| `avoid` | String[] | આ ઘટકો ધરાવતી પ્રોડક્ટ્સ ટાળો |
| `recommend_to` | String[] | કઈ કેટેગરીમાં રીકમન્ડેશન મળશે |

### Recommendation Entry (inside a category)

| Field | Type | Description |
|-------|------|-------------|
| `name` | String | ભલામણ કરેલ પ્રોડક્ટ/ફૂડ |
| `reason` | String | શા માટે રીકમન્ડ કર્યું |
| `contains` | String[] | મુખ્ય ઘટકો |
| `tags` | String[] | ટાર્ગેટ ઓડિયન્સ (e.g., `weight_loss`, `vegan`, `diabetes`) |

**Example Categories:** `general`, `weight_loss`, `weight_gain`, `diabetes`, `hypertension`, `high_protein`, `vegetarian`, `vegan`

**Example Recommendations:**

| Name | Reason | Tags |
|------|--------|------|
| Roasted Chana | High protein and low fat | general, weight_loss, vegetarian, vegan |
| Roasted Makhana | Light and nutrient-rich snack | general, weight_loss, hypertension_friendly |
| Baked Multigrain Chips | Lower oil than fried chips | general, vegetarian |
| Mixed Nuts | Healthy calorie source | weight_gain, high_protein |
| Unsalted Almonds | Low glycemic snack | diabetes, vegan |

---

## 5. Exercise Table (કસરત કોષ્ટક) — `exercises.json`

### Exercise Routine

| Field | Type | Description |
|-------|------|-------------|
| `exercise` | String | કસરતનું નામ |
| `type` | String (`Cardio` / `Strength` / `Mobility & Core` / `Strength & Cardio`) | પ્રકાર |
| `duration` | String (e.g., "45 mins") | સમયગાળો |
| `frequency` | Object `{ days_per_week: Number }` | અઠવાડિયામાં કેટલા દિવસ |
| `difficulty` | String (`Beginner` / `Intermediate` / `Advanced`) | મુશ્કેલી સ્તર |
| `equipment` | String (`None` / `Dumbbells` / `Gym` / `Mat` / `Pool or Bicycle`) | સાધનો |
| `estimated_calories_per_hour` | Number | અંદાજિત કેલરી બર્ન |

### Goals → Routines

| Goal | Focus | Example Routines |
|------|-------|-----------------|
| **Weight Loss** | Fat Loss & Metabolic Conditioning | Brisk Walking (45m, 5×/week, 300 cal/h), Full Body Dumbbell Circuit (30m, 4×/week, 450 cal/h), HIIT Sprints (20m, 3×/week, 600 cal/h) |
| **Weight Gain** | Hypertrophy & Strength Training | Bodyweight Squats & Pushups (30m, 3×/week, 250 cal/h), Upper/Lower Body Split (60m, 4×/week, 350 cal/h) |
| **Maintain** | Overall Health, Mobility & Endurance | Yoga or Pilates (45m, 3×/week, 200 cal/h), Moderate Swimming or Cycling (45m, 3×/week, 400 cal/h) |

### Modifications (Medical / BMI / Age)

| Condition | Modification |
|-----------|-------------|
| Hypertension | Avoid heavy lifting (Valsalva), prioritize LISS cardio |
| Diabetes | Exercise at same time daily, keep fast-acting carbs nearby |
| Obese BMI | Avoid high-impact jumping, start with walking/swimming/cycling |
| Underweight BMI | Limit steady-state cardio, focus on resistance training |
| Senior (age) | Low-impact exercises, mobility work, balance training |

---

## 6. API Request/Response (JSON)

### POST `/api/product/scan` — Barcode Scan

**Request:**
```json
{
  "barcode": "8901234501234"
}
```

**Response (200 — Found in DB):**
```json
{
  "data": {
    "_id": "664a1b2c3d4e5f6a7b8c9d0e",
    "barcode": "8901234501234",
    "name": "Maggi Noodles",
    "brand": "Nestle",
    "category": "Noodles",
    "source": "barcode",
    "analysis": {
      "color": "Yellow",
      "score": 52,
      "matchedIngredients": [
        { "category": "harmful", "ingredient": "palm oil", "reason": "High in saturated fat" },
        { "category": "good", "ingredient": "wheat flour", "reason": "Whole grain source" }
      ],
      "unknownIngredients": []
    },
    "scores": { "realness": 0, "goodness": 0, "harmness": 0, "overall": 52 },
    "verdict": {
      "label": "Moderate",
      "color": "#dda15e",
      "emoji": "🟡",
      "message": "Mixed ingredients — consume in moderation."
    },
    "nutriments": {
      "energy_kcal_100g": 385,
      "proteins_100g": 10.2,
      "carbohydrates_100g": 62.4,
      "fat_100g": 14.3,
      "saturated_fat_100g": 6.1,
      "sugars_100g": 4.8,
      "sodium_100g": 1.2,
      "fiber_100g": 2.5
    },
    "nutriscoreGrade": "c",
    "allergens": ["Wheat", "Soy"],
    "novaGroup": 3,
    "timesScanned": 5,
    "lastScannedAt": "2025-07-22T10:30:00Z"
  },
  "message": "Product found in database"
}
```

**Response (404 — Not Found):**
```json
{
  "error": "Product with barcode 8901234501234 not found",
  "canAddManually": true
}
```

---

### POST `/api/product/manual` — Add Manually

<<<<<<< HEAD
**Request:**
```json
{
  "productName": "Homemade Snack Mix",
  "brand": "Local",
  "category": "Snacks",
  "ingredientsText": "Wheat Flour, Sugar, Palm Oil, Salt",
  "barcode": "8901111111111",
  "servingSize": "100g",
  "allergens": ["Wheat"],
  "nutriments": {
    "energy_kcal_100g": 450,
    "proteins_100g": 6,
    "carbohydrates_100g": 60,
    "fat_100g": 20
  }
}
```

**Response (201):**
```json
{
  "data": { "<full Product object>" },
  "message": "Product created successfully"
}
=======
| Folder | Stack | Job |
|--------|-------|-----|
| `NutriVision-ui2/` | React + Vite + Tailwind | The website the user sees. Landing page + (future) scan UI. |
| `backend-bridge/` | Bun + Hono + Mongoose | **The backend you wrote.** Receives requests from UI, fetches data from Open Food Facts, sends ingredients to the ML engine, saves results to MongoDB, returns a clean response. |
| `backend-ml/` | Python + Flask + rapidfuzz | The AI. Runs OCR on a product image, cleans the text, fuzzy-matches each ingredient against `data/ingredients_db.json`, and returns a score + color + matched/unknown ingredients. |

---

## Data Flow (what your backend does)

There are **3 input flows**, all in `backend-bridge/routes/product.ts`:

### Flow 1 — Barcode Scan  `POST /api/product/scan`
```
barcode ─▶ bridge checks MongoDB cache
            ├─ hit  ▶ return cached product (timesScanned +1)
            └─ miss ▶ OFC API (by barcode) ─▶ clean data
                        └─▶ ML engine (ingredients text) ─▶ score
                              └─▶ save to MongoDB ─▶ return
```

### Flow 2 — Search by Name  `POST /api/product/search`
```
query ─▶ bridge checks MongoDB cache (name regex)
          └─ miss ▶ OFC API (search) ─▶ clean ─▶ ML ─▶ save ─▶ return
```

### Flow 3 — Manual (text or photo)  `POST /api/product/manual`
Used when a product is **not** in our DB **and** not in Open Food Facts
(e.g. a barcode scan that OFC doesn't know). The user fills a full form:
`barcode, name, brand, category, servingSize, allergens, novaGroup,
nutriscoreGrade, nutriscoreScore, nutriments, imageUrl` + ingredients
either **typed** or from a **photo** (OCR).
```
imageBase64 ─▶ (if image) ML /api/analyze-label → OCR + analysis
text        ─▶ ML /api/analyze-text → analysis
              └─▶ save FULL form (no OFC data) ─▶ return
```
> If `/scan` or `/search` returns `404` with `canAddManually: true`,
> the frontend should open this manual form (pre-filled with the barcode).

### Read endpoints
- `GET /api/product/recent` — last 20 scanned
- `GET /api/product/top` — top 10 by score
- `GET /api/product/:id` — one product

### Health
- `GET /api/health` — `{ status: "ok" }`

---

## How to run

### One command (recommended)
From the **project root**:
```bash
bun run dev
```
This starts all three concurrently (logs prefixed `[ML]`, `[BRIDGE]`, `[UI]`):
`backend-ml` (:5001) → `backend-bridge` (:3000) → `NutriVision-ui2` (:5173).
Press `Ctrl+C` to stop all of them.

> Requires deps installed in each folder first (see below), and Python deps
> for the ML service: `pip install -r backend-ml/requirements.txt`.

### Or run them separately

### 1. backend-ml (Python) — run FIRST
```bash
cd backend-ml
pip install -r requirements.txt
python app.py
# ▶ runs on http://localhost:5001
```

### 2. backend-bridge (Bun) — the middleware
```bash
cd backend-bridge
bun install
bun run index.ts
# ▶ runs on http://localhost:3000
```
Needs `.env` with `MONGO_URI=<your mongo connection string>`.

### 3. NutriVision-ui2 (React)
```bash
cd NutriVision-ui2
npm install
npm run dev
# ▶ runs on http://localhost:5173
```
Needs `VITE_API_URL` (optional, defaults to `http://localhost:3000`):
```
# NutriVision-ui2/.env
VITE_API_URL=http://localhost:3000
```

**Frontend pages (wired to the bridge):**
| Route | Page | What it does |
|-------|------|--------------|
| `/scan` | ScanPage | Barcode **or** name search → calls `/api/product/scan` or `/search`. On hit → product detail. On `404 + canAddManually` → redirects to `/add?barcode=…`. |
| `/add` | AddProductPage | Full manual form (name, brand, category, serving, allergens, NOVA, Nutri-Score, image) + ingredients typed **or** photo (OCR). Calls `/api/product/manual`. |
| `/products` | ProductsPage | Lists Top-rated + Recently-scanned (`/top`, `/recent`). |
| `/products/:id` | ProductDetailsPage | Full report: score/verdict, analyzed ingredients, nutrition, OFC info, parsed ingredients, alternatives. |
| `/` | LandingPage | Marketing site. |
| `/about` | AboutPage | About. |

> Camera barcode scanning is stubbed (type/paste barcode for now) — a
> `@zxing/browser` / `html5-qrcode` step can be dropped into ScanPage later.

---

## Environment variables

**`backend-bridge/.env`**
```
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.../nutri-vision
```

**ML server**
- Hard-coded to `localhost:5001` inside `backend-ml/app.py`.
- Make sure `backend-ml/data/ingredients_db.json` exists (the scoring DB).

---

## File map (backend-bridge)

```
backend-bridge/
├── index.ts                 # entry: starts Hono + connects DB + Bun.serve(:3000)
├── config/db.ts             # MongoDB connection (reads MONGO_URI)
├── routes/product.ts        # all /api/product/* endpoints + flow logic
├── services/ofc.service.ts  # Open Food Facts API → clean product data
├── models/products.ts       # Mongoose schema + enums + score→verdict helper
└── .env                     # secrets (MONGO_URI)
>>>>>>> b4b3d4e61a80506a7c95ade2269e094ba52b6e57
```

---

### POST `/api/product/search` — Search by Name

**Request:**
```json
{
  "query": "Maggi Noodles"
}
```

**Response (200):** Same format as scan response.

<<<<<<< HEAD
---

### POST `/api/product/recommendations` — Guest Recommendations

**Request:**
```json
{
  "age": 25,
  "gender": "Male",
  "height_cm": 175,
  "weight_kg": 80,
  "goal": "Weight Loss",
  "activity_level": "Moderate",
  "diet": "Vegetarian",
  "exercise_level": "Beginner",
  "medical_conditions": ["None"],
  "allergies": ["Peanut"]
}
```

**Response (200):**
```json
{
  "status": "success",
  "data": {
    "user_summary": {
      "bmi": 26.1,
      "bmi_category": "Overweight",
      "daily_calorie_target": 2100
    },
    "recommendations": {
      "exercises": {
        "goal": "Weight Loss",
        "focus": "Fat Loss & Metabolic Conditioning",
        "routines": [
          {
            "exercise": "Brisk Walking",
            "type": "Cardio",
            "duration": "45 mins",
            "frequency": { "days_per_week": 5 },
            "difficulty": "Beginner",
            "equipment": "None",
            "estimated_calories_per_hour": 300
          }
        ],
        "modifications": ["Avoid high-impact jumping exercises initially to protect joints."],
        "safety_notes": ["Always include a 5-10 minute dynamic warm-up before starting."]
      },
      "products": {
        "recommendations": {
          "general": [
            { "name": "Roasted Chana", "reason": "High protein and low fat.", "contains": ["chickpea"], "tags": ["general", "weight_loss", "vegetarian"] }
          ],
          "weight_loss": [
            { "name": "Roasted Makhana", "reason": "Low calorie alternative.", "contains": ["fox nut"], "tags": ["weight_loss", "vegetarian"] }
          ]
        }
      }
    }
  }
}
```

---

### GET `/api/product/recent` — Recent Scans

**Response:**
```json
{
  "data": [
    { "<Product object>" },
    { "<Product object>" }
  ]
}
```

---

### GET `/api/product/top` — Top 10 Products

**Response:** Same format as recent.

---

### GET `/api/product/:id` — Get by ID

**Response:**
```json
{
  "data": { "<Full Product object>" }
}
```

---

### PATCH `/api/product/:id` — Edit Product

**Request:**
```json
{
  "name": "Updated Name",
  "brand": "Updated Brand",
  "category": "New Category"
}
```

**Response:**
```json
{
  "data": { "<Updated Product object>" },
  "message": "Updated"
}
```

---

### POST `/api/product/:id/reanalyze` — Re-run ML Analysis

**Response:**
```json
{
  "data": { "<Product with new analysis>" },
  "message": "Re-analyzed"
}
```

---

### POST `/api/product/:id/recommend` — ML Product Alternatives

**Response:**
```json
{
  "data": {
    "category": "Snacks",
    "recommendation_reason": ["Lower in saturated fat", "Higher protein content"],
    "alternatives": [
      { "name": "Roasted Chana", "reason": "High protein and low fat", "score": 85 },
      { "name": "Baked Multigrain Chips", "reason": "Lower oil than fried chips", "score": 72 }
    ]
  }
}
```

---

### POST `/api/add-ingredient` — Teach ML New Ingredient

**Request:**
```json
{
  "name": "sodium benzoate",
  "category": "harmful",
  "penalty": 10,
  "reason": "Common preservative with health concerns"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Ingredient 'sodium benzoate' added/updated as harmful",
  "total": 1526
}
```

---

### POST `/api/classify-ingredient` — AI Classification

**Request:**
```json
{
  "names": ["sodium benzoate", "xanthan gum", "tocopherol"]
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Classification complete",
  "ingredients": {
    "sodium benzoate": { "category": "harmful", "confidence": 0.95 },
    "xanthan gum": { "category": "neutral", "confidence": 0.88 },
    "tocopherol": { "category": "good", "confidence": 0.92 }
  }
}
```

---

### GET `/api/health` — Health Check

**Response:**
```json
{
  "status": "ok"
}
```

---

> **Project:** NutriVision — Food Ingredient Health Analyzer
> **Author:** @Om Upadhyay
> **Chapter 5 — Data Dictionary** covers all database schemas, JSON structures, and API contracts used across the system.
=======
> `barcode` is documented as unique but `unique` is not enforced on the schema —
> safe to add later if you want to prevent duplicate scans of the same barcode.
>>>>>>> b4b3d4e61a80506a7c95ade2269e094ba52b6e57
