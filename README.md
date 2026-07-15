# NutriVision — Food Ingredient Health Analyzer

> Scan a food product (barcode / name / photo) → AI reads the ingredients →
> gives a **health score (0–100)**, a **verdict** (Excellent → Avoid), and
> **better alternatives**.

---

## TL;DR (ટૂંકમાં)

આપણી પાસે **ત્રણ** અલગ ભાગ છે:

1. **NutriVision-ui2** → યુઝર જુએ છે એ વેબસાઇટ (React + Vite).
2. **backend-bridge** → બધું જોડતો મધ્યમ સર�ર (Bun + Hono + MongoDB). આ તારું "backend" છે.
3. **backend-ml** → Python (Flask) AI એન્જિન: OCR કરે છે, ટેક્સ્ટ સાફ કરે છે, અને હેલ્થ સ્કોર કાઢે છે.

ફ્લો સાદો છે:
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

## Data Flow (તારું backend શું કરે છે)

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
```
imageBase64 ─▶ (if image) ML /ocr step extracts text via OCR
text        ─▶ ML engine analyzes raw text ─▶ save (no OFC data) ─▶ return
```

### Read endpoints
- `GET /api/product/recent` — last 20 scanned
- `GET /api/product/top` — top 10 by score
- `GET /api/product/:id` — one product

### Health
- `GET /api/health` — `{ status: "ok" }`

---

## How to run (ચલાવવા માટે)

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

## ⚠️ Known issues to fix (backend-bridge)

These were found during review — the bridge is **not yet wired correctly to the ML service**:

1. **`.env` vs code mismatch** — `.env` has `MONGO_URL` but `config/db.ts` reads
   `process.env.MONGO_URI`. DB connection will always fail until names match.
2. **ML URL / port / endpoint wrong** — `routes/product.ts` calls
   `http://localhost:8000/analyze` and `http://localhost:8000/ocr`, but
   `backend-ml` actually runs on **port 5001** at **`/api/analyze-label`** and
   accepts a **multipart image upload**, not JSON `{ ingredients_text }`. There is
   no `/ocr` endpoint (OCR is internal to `/api/analyze-label`).
3. **ML response field-name mismatch** — route reads `mlData.structured_ingredients`,
   `mlData.data.matchedIngredients`, `mlData.data.unknownIngredients`, but the ML
   returns `"structured ingredients"`, `matched_ingredients`, `unknown_ingredients`.
   (Note: `models/products.ts` already has a *correct* parser `mlResponseToProduct`
   with the right names — but the route doesn't use it.)
4. **`/manual` always fails validation** — schema requires
   `structuredIngredients.length > 0`, and the route passes `mlData.structured_ingredients || []`
   which is `[]` because of bug #3 → `ValidationError` on every manual request.
5. **No `scores` object from ML** — ML returns only a single `data.score` number,
   not `realness/goodness/harmness/overall`. The detailed score fields stay 0.
6. **No error handling around external fetches** — if OFC or ML is down, the route
   throws and returns a 500 instead of a clean 502.
7. `barcode` is marked "unique" in a comment but `unique` is never set on the schema.

> See the chat summary for the full explanation and suggested fixes.
