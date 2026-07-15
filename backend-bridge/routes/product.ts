// ═══════════════════════════════════════════════════════
// FILE: src/routes/product.ts
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import { Product, getVerdictFromScore } from "../models/products";
import { fetchByBarcode, fetchByName } from "../services/ofc.service";

const app = new Hono();

// ML service (backend-ml / Flask) runs on :5001
// Text analysis → /api/analyze-text   |   Image (OCR) → /api/analyze-label
const ML_URL = process.env.ML_URL || "http://localhost:5001";


// ═══════════════════════════════════════════════════
// FLOW 1: BARCODE SCAN
// ═══════════════════════════════════════════════════

app.post("/scan", async (c) => {
  const { barcode } = await c.req.json();
  if (!barcode) return c.json({ error: "Barcode required" }, 400);

  // Step 1: DB cache check
  const cached = await Product.findOne({ barcode });
  if (cached) {
    cached.timesScanned += 1;
    await cached.save();
    return c.json({ data: cached, message: "Found in cache" });
  }

  // Step 2: OFC API → clean data
  let ofcData: any;
  try {
    ofcData = await fetchByBarcode(barcode);
  } catch (e: any) {
    return c.json({ error: e.message || "Product not found" }, 404);
  }

  // Step 3: Send to ML
  let mlData: any;
  try {
    mlData = await callML(ofcData.ingredientsText);
  } catch (e: any) {
    return c.json({ error: e.message || "ML analysis failed" }, 502);
  }

  // Step 4: Save to DB
  const product = await createProduct(ofcData, mlData);
  return c.json({ data: product, message: "Analyzed and saved" });
});


// ═══════════════════════════════════════════════════
// FLOW 2: SEARCH BY NAME
// ═══════════════════════════════════════════════════

app.post("/search", async (c) => {
  const { query } = await c.req.json();
  if (!query) return c.json({ error: "Query required" }, 400);

  const cached = await Product.findOne({
    name: new RegExp(query, "i"),
  });
  if (cached) {
    cached.timesScanned += 1;
    await cached.save();
    return c.json({ data: cached, message: "Found in cache" });
  }

  let ofcData: any;
  try {
    ofcData = await fetchByName(query);
  } catch (e: any) {
    return c.json({ error: e.message || "Product not found" }, 404);
  }

  let mlData: any;
  try {
    mlData = await callML(ofcData.ingredientsText);
  } catch (e: any) {
    return c.json({ error: e.message || "ML analysis failed" }, 502);
  }

  const product = await createProduct(ofcData, mlData);
  return c.json({ data: product, message: "Analyzed and saved" });
});


// ═══════════════════════════════════════════════════
// FLOW 3: MANUAL (text or OCR)
// ═══════════════════════════════════════════════════

app.post("/manual", async (c) => {
  const { productName, ingredientsText, imageBase64, source } = await c.req.json();

  if (!ingredientsText && !imageBase64) {
    return c.json({ error: "Text or image required" }, 400);
  }

  let rawText = ingredientsText;
  let mlData: any;

  try {
    // If photo → OCR + analysis in one ML call
    if (imageBase64 && !rawText) {
      mlData = await callMLImage(imageBase64);
      rawText = mlData["extract text"];
    } else {
      // Text (or text + image, prefer given text) → analyze directly
      mlData = await callML(rawText);
    }
  } catch (e: any) {
    return c.json({ error: e.message || "ML analysis failed" }, 502);
  }

  if (!rawText) return c.json({ error: "Could not extract text" }, 400);

  // Save — no OFC data for manual products
  const scores = buildScores(mlData);
  const product = await Product.create({
    barcode: null,
    name: productName || "Unknown Product",
    brand: null,
    category: null,
    imageUrl: null,
    source: source || "manual_text",
    servingSize: null,
    allergens: null,
    novaGroup: null,
    nutriscoreGrade: null,
    nutriscoreScore: null,
    nutriments: null,
    extractedText: rawText,
    structuredIngredients: structuredFromML(mlData),
    analysis: buildAnalysis(mlData),
    scores,
    verdict: getVerdictFromScore(scores.overall),
    alternatives: [],
    timesScanned: 1,
  });

  return c.json({ data: product, message: "Analyzed and saved" });
});


// ═══════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════

/**
 * Call ML model with raw ingredient TEXT.
 * ML returns: { status, data:{score,color,matched_ingredients,unknown_ingredients},
 *               "extract text", "structured ingredients":[...] }
 */
async function callML(ingredientsText: string) {
  const res = await fetch(`${ML_URL}/api/analyze-text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients_text: ingredientsText }),
  });
  const data: any = await res.json();
  if (data.status === "error") {
    throw new Error(data.message || "ML analysis failed");
  }
  return data;
}

/**
 * Call ML model with an image (base64) → OCR + analysis in one go.
 * ML /api/analyze-label expects a multipart file under field "image".
 */
async function callMLImage(imageBase64: string) {
  const base64 = imageBase64.includes(",")
    ? imageBase64.split(",")[1]!
    : imageBase64;
  const buffer = Buffer.from(base64, "base64");
  const file = new File([buffer], "upload.png", { type: "image/png" });
  const form = new FormData();
  form.append("image", file);

  const res = await fetch(`${ML_URL}/api/analyze-label`, {
    method: "POST",
    body: form,
  });
  const data: any = await res.json();
  if (data.status === "error") {
    throw new Error(data.message || "OCR / ML analysis failed");
  }
  return data;
}

/** Map raw ML response → our analysis sub-document (correct field names!) */
function buildAnalysis(ml: any) {
  const d = ml?.data ?? {};
  return {
    color: d.color ?? "Yellow",
    matchedIngredients: d.matched_ingredients ?? [],
    score: d.score ?? 0,
    unknownIngredients: d.unknown_ingredients ?? [],
  };
}

/** ML returns a single score; build the full breakdown (detailed = 0). */
function buildScores(ml: any) {
  return ml?.scores ?? {
    realness: 0,
    goodness: 0,
    harmness: 0,
    overall: ml?.data?.score ?? 0,
  };
}

/** Structured ingredients from ML (key has a space!). */
function structuredFromML(ml: any) {
  return ml?.["structured ingredients"] ?? [];
}

/** Create product from OFC + ML data */
async function createProduct(ofcData: any, mlData: any) {
  const scores = buildScores(mlData);

  // Find alternatives from DB
  const alternatives = await Product.find({
    category: ofcData.category,
    "scores.overall": { $gt: (scores.overall || 0) + 10 },
  })
    .sort({ "scores.overall": -1 })
    .limit(3)
    .select("name brand scores.overall imageUrl barcode")
    .lean();

  return Product.create({
    barcode: ofcData.barcode,
    name: ofcData.name,
    brand: ofcData.brand,
    category: ofcData.category,
    imageUrl: ofcData.imageUrl,
    source: ofcData.source,
    servingSize: ofcData.servingSize,
    allergens: ofcData.allergens,
    novaGroup: ofcData.novaGroup,
    nutriscoreGrade: ofcData.nutriscoreGrade,
    nutriscoreScore: ofcData.nutriscoreScore,
    nutriments: ofcData.nutriments,
    extractedText: ofcData.ingredientsText,
    structuredIngredients: ofcData.structuredIngredients,
    analysis: buildAnalysis(mlData),
    scores,
    verdict: getVerdictFromScore(scores.overall),
    alternatives: alternatives.map((a: any) => ({
      name: a.name, brand: a.brand, score: a.scores.overall,
      imageUrl: a.imageUrl, barcode: a.barcode,
    })),
    timesScanned: 1,
  });
}


// ═══════════════════════════════════════════════════
// GET ROUTES
// ═══════════════════════════════════════════════════

app.get("/:id", async (c) => {
  const p = await Product.findById(c.req.param("id"));
  if (!p) return c.json({ error: "Not found" }, 404);
  return c.json({ data: p });
});

app.get("/recent", async (c) => {
  return c.json({ data: await Product.find().sort({ createdAt: -1 }).limit(20).lean() });
});

app.get("/top", async (c) => {
  return c.json({ data: await Product.find().sort({ "scores.overall": -1 }).limit(10).lean() });
});

export default app;
