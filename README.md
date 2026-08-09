# NutriVision â€” Food Ingredient Health Analyzer

> Scan a food product (barcode / name / photo) â†’ AI reads the ingredients â†’
> gives a **health score (0â€“100)**, a **verdict** (Excellent â†’ Avoid), and
> **better alternatives**.

---

## TL;DR

We have **three** separate parts:

1. **NutriVision-ui2** â†’ the website the user sees (React + Vite).
2. **backend-bridge** â†’ the middle server that connects everything (Bun + Hono + MongoDB). This is your "backend".
3. **backend-ml** â†’ Python (Flask) AI engine: does OCR, cleans the text, and calculates the health score.

The flow is simple:
**UI â†’ bridge â†’ (Open Food Facts API + ML) â†’ MongoDB â†’ UI**.

---

## System Architecture

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚   NutriVision-ui2        â”‚   React + Vite  (dev: localhost:5173)
â”‚   (Frontend / Website)   â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
            â”‚  HTTP  (JSON)
            â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”        â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚   backend-bridge         â”‚        â”‚  Open Food Facts API          â”‚
â”‚   (Bun + Hono)           â”‚â”€â”€â”€â”€â”€â”€â”€â–¶â”‚  (external, world.openfoodâ€¦)  â”‚
â”‚   Port: 3000             â”‚        â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
â”‚                          â”‚        â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚   - routes/product.ts    â”‚â”€â”€â”€â”€â”€â”€â”€â–¶â”‚  backend-ml (Flask)           â”‚
â”‚   - services/ofc.service â”‚  HTTP  â”‚  Port: 5001                   â”‚
â”‚   - models/products.ts   â”‚        â”‚  OCR + scoring engine         â”‚
â”‚   - config/db.ts         â”‚        â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
            â”‚  Mongoose
            â–¼
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚   MongoDB (Atlas cloud)  â”‚   product collection
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

---

## What each folder does

| Folder | Stack | Job |
|--------|-------|-----|
| `NutriVision-ui2/` | React + Vite + Tailwind | The website the user sees. Landing page + (future) scan UI. |
| `backend-bridge/` | Bun + Hono + Mongoose | **The backend you wrote.** Receives requests from UI, fetches data from Open Food Facts, sends ingredients to the ML engine, saves results to MongoDB, returns a clean response. |
| `backend-ml/` | Python + Flask + rapidfuzz | The AI. Runs OCR on a product image, cleans the text, fuzzy-matches each ingredient against `data/ingredients_db.json`, and returns a score + color + matched/unknown ingredients. |

---

## Data Flow (what your backend does)

There are **3 input flows**, all in `backend-bridge/routes/product.ts`:

### Flow 1 â€” Barcode Scan  `POST /api/product/scan`
```
barcode â”€â–¶ bridge checks MongoDB cache
            â”œâ”€ hit  â–¶ return cached product (timesScanned +1)
            â””â”€ miss â–¶ OFC API (by barcode) â”€â–¶ clean data
                        â””â”€â–¶ ML engine (ingredients text) â”€â–¶ score
                              â””â”€â–¶ save to MongoDB â”€â–¶ return
```

### Flow 2 â€” Search by Name  `POST /api/product/search`
```
query â”€â–¶ bridge checks MongoDB cache (name regex)
          â””â”€ miss â–¶ OFC API (search) â”€â–¶ clean â”€â–¶ ML â”€â–¶ save â”€â–¶ return
```

### Flow 3 â€” Manual (text or photo)  `POST /api/product/manual`
Used when a product is **not** in our DB **and** not in Open Food Facts
(e.g. a barcode scan that OFC doesn't know). The user fills a full form:
`barcode, name, brand, category, servingSize, allergens, novaGroup,
nutriscoreGrade, nutriscoreScore, nutriments, imageUrl` + ingredients
either **typed** or from a **photo** (OCR).
```
imageBase64 â”€â–¶ (if image) ML /api/analyze-label â†’ OCR + analysis
text        â”€â–¶ ML /api/analyze-text â†’ analysis
              â””â”€â–¶ save FULL form (no OFC data) â”€â–¶ return
```
> If `/scan` or `/search` returns `404` with `canAddManually: true`,
> the frontend should open this manual form (pre-filled with the barcode).

### Read endpoints
- `GET /api/product/recent` â€” last 20 scanned
- `GET /api/product/top` â€” top 10 by score
- `GET /api/product/:id` â€” one product

### Health
- `GET /api/health` â€” `{ status: "ok" }`

---

## How to run

### One command (recommended)
From the **project root**:
```bash
bun run dev
```
This starts all three concurrently (logs prefixed `[ML]`, `[BRIDGE]`, `[UI]`):
`backend-ml` (:5001) â†’ `backend-bridge` (:3000) â†’ `NutriVision-ui2` (:5173).
Press `Ctrl+C` to stop all of them.

> Requires deps installed in each folder first (see below), and Python deps
> for the ML service: `pip install -r backend-ml/requirements.txt`.

### Or run them separately

### 1. backend-ml (Python) â€” run FIRST
```bash
cd backend-ml
pip install -r requirements.txt
python app.py
# â–¶ runs on http://localhost:5001
```

### 2. backend-bridge (Bun) â€” the middleware
```bash
cd backend-bridge
bun install
bun run index.ts
# â–¶ runs on http://localhost:3000
```
Needs `.env` with `MONGO_URI=<your mongo connection string>`.

### 3. NutriVision-ui2 (React)
```bash
cd NutriVision-ui2
npm install
npm run dev
# â–¶ runs on http://localhost:5173
```
Needs `VITE_API_URL` (optional, defaults to `http://localhost:3000`):
```
# NutriVision-ui2/.env
VITE_API_URL=http://localhost:3000
```

**Frontend pages (wired to the bridge):**
| Route | Page | What it does |
|-------|------|--------------|
| `/scan` | ScanPage | Barcode **or** name search â†’ calls `/api/product/scan` or `/search`. On hit â†’ product detail. On `404 + canAddManually` â†’ redirects to `/add?barcode=â€¦`. |
| `/add` | AddProductPage | Full manual form (name, brand, category, serving, allergens, NOVA, Nutri-Score, image) + ingredients typed **or** photo (OCR). Calls `/api/product/manual`. |
| `/products` | ProductsPage | Lists Top-rated + Recently-scanned (`/top`, `/recent`). |
| `/products/:id` | ProductDetailsPage | Full report: score/verdict, analyzed ingredients, nutrition, OFC info, parsed ingredients, alternatives. |
| `/` | LandingPage | Marketing site. |
| `/about` | AboutPage | About. |

> Camera barcode scanning is stubbed (type/paste barcode for now) â€” a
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
â”œâ”€â”€ index.ts                 # entry: starts Hono + connects DB + Bun.serve(:3000)
â”œâ”€â”€ config/db.ts             # MongoDB connection (reads MONGO_URI)
â”œâ”€â”€ routes/product.ts        # all /api/product/* endpoints + flow logic
â”œâ”€â”€ services/ofc.service.ts  # Open Food Facts API â†’ clean product data
â”œâ”€â”€ models/products.ts       # Mongoose schema + enums + scoreâ†’verdict helper
â””â”€â”€ .env                     # secrets (MONGO_URI)
```

---

## âš ï¸ Known limitations (backend-bridge)

These were reviewed and the wiring is now correct:

1. **DB env var** â€” `config/db.ts` accepts **either** `MONGO_URI` or `MONGO_URL`
   (your `.env` uses `MONGO_URL`). One less thing to break.
2. **ML service** â€” bridge now points to `http://localhost:5001`
   (set `ML_URL` env to override):
   - text â†’ `POST /api/analyze-text` (JSON `{ ingredients_text }`)
   - image â†’ `POST /api/analyze-label` (multipart, OCR + analysis)
   The `backend-ml` `/api/analyze-text` endpoint was added so text from
   Open Food Facts can be scored without an image.
3. **ML field names** â€” route reads the exact keys the ML returns
   (`"structured ingredients"`, `matched_ingredients`, `unknown_ingredients`,
   `data.score`, `extract text`) via small `buildAnalysis` / `buildScores` /
   `structuredFromML` helpers.
4. **`/manual` validation** â€” `structuredIngredients` no longer requires â‰¥1 item,
   so manual/photo scans save correctly even when the parser finds nothing.
5. **Error handling** â€” external OFC/ML failures now return `404` / `502`
   with a clear message instead of crashing.
6. **`scores` detail** â€” ML returns a single `score`; `realness/goodness/harmness`
   stay `0` until the ML engine is extended to return them (the schema already
   supports them).

> `barcode` is documented as unique but `unique` is not enforced on the schema â€”
> safe to add later if you want to prevent duplicate scans of the same barcode.