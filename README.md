# NutriVision — Food Ingredient Health Analyzer

> Scan a food product (barcode / name / photo) → AI reads the ingredients →
> gives a **health score (0–100)**, a **verdict** (Excellent → Avoid), and
> **better alternatives**.

---

## TL;DR

We have **three** separate parts:

1. **NutriVision-ui2** → the website the user sees (React + Vite).
2. **backend-bridge** → the middle server that connects everything (Bun + Hono + MongoDB). This is your "backend".
3. **backend-ml** → Python (Flask) AI engine: does OCR, cleans the text, and calculates the health score.

The flow is simple:
**UI → bridge → (Open Food Facts API + ML) → MongoDB → UI**.

---

## System Architecture

```
┌─────────────────────────┐
│   NutriVision-ui2        │   React + Vite  (dev: localhost:5173)
│   (Frontend / Website)   │
└───────────┬─────────────┘
            │  HTTP  (JSON)
            ▼
┌─────────────────────────┐        ┌──────────────────────────────┐
│   backend-bridge         │        │  Open Food Facts API          │
│   (Bun + Hono)           │───────▶│  (external, world.openfood…)  │
│   Port: 3000             │        └──────────────────────────────┘
│                          │        ┌──────────────────────────────┐
│   - routes/product.ts    │───────▶│  backend-ml (Flask)           │
│   - services/ofc.service │  HTTP  │  Port: 5001                   │
│   - models/products.ts   │        │  OCR + scoring engine         │
│   - config/db.ts         │        └──────────────────────────────┘
└───────────┬─────────────┘
            │  Mongoose
            ▼
┌─────────────────────────┐
│   MongoDB (Atlas cloud)  │   product collection
└─────────────────────────┘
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
```

---

## ⚠️ Known limitations (backend-bridge)

These were reviewed and the wiring is now correct:

1. **DB env var** — `config/db.ts` accepts **either** `MONGO_URI` or `MONGO_URL`
   (your `.env` uses `MONGO_URL`). One less thing to break.
2. **ML service** — bridge now points to `http://localhost:5001`
   (set `ML_URL` env to override):
   - text → `POST /api/analyze-text` (JSON `{ ingredients_text }`)
   - image → `POST /api/analyze-label` (multipart, OCR + analysis)
   The `backend-ml` `/api/analyze-text` endpoint was added so text from
   Open Food Facts can be scored without an image.
3. **ML field names** — route reads the exact keys the ML returns
   (`"structured ingredients"`, `matched_ingredients`, `unknown_ingredients`,
   `data.score`, `extract text`) via small `buildAnalysis` / `buildScores` /
   `structuredFromML` helpers.
4. **`/manual` validation** — `structuredIngredients` no longer requires ≥1 item,
   so manual/photo scans save correctly even when the parser finds nothing.
5. **Error handling** — external OFC/ML failures now return `404` / `502`
   with a clear message instead of crashing.
6. **`scores` detail** — ML returns a single `score`; `realness/goodness/harmness`
   stay `0` until the ML engine is extended to return them (the schema already
   supports them).

> `barcode` is documented as unique but `unique` is not enforced on the schema —
> safe to add later if you want to prevent duplicate scans of the same barcode.