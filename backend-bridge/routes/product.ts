// ═══════════════════════════════════════════════════════
// FILE: src/routes/product.ts
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import mongoose from "mongoose";
import { Product, getVerdictFromScore } from "../models/products";
import { UpdateRequest, UpdateStatus } from "../models/updateRequest";
import { fetchByBarcode, fetchByName } from "../services/ofc.service";
import { requireAuth, optionalAuth, isSupervisorOrAdmin } from "../middleware/auth";
import { pickEditable } from "../utils/productEdit";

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
    return c.json({ error: e.message || "Product not found", canAddManually: true }, 404);
  }

  // Step 3: Check ingredients before calling ML
  if (!ofcData.ingredientsText?.trim()) {
    return c.json({
      error: "This product was found on Open Food Facts but has no ingredient data listed. Please add it manually with ingredients text or a photo.",
      canAddManually: true,
    }, 400);
  }

  // Step 4: Send to ML
  let mlData: any;
  try {
    mlData = await callML(ofcData.ingredientsText);
  } catch (e: any) {
    return c.json({ error: e.message || "ML analysis failed" }, 502);
  }

  // Step 5: Save to DB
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
    return c.json({ error: e.message || "Product not found", canAddManually: true }, 404);
  }

  if (!ofcData.ingredientsText?.trim()) {
    return c.json({
      error: "This product was found on Open Food Facts but has no ingredient data listed. Please add it manually with ingredients text or a photo.",
      canAddManually: true,
    }, 400);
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

app.post("/manual", requireAuth, async (c) => {
  const me = c.get("authUser");
  const body = await c.req.json();
  const {
    barcode,
    productName,
    brand,
    category,
    imageUrl,
    servingSize,
    allergens,
    novaGroup,
    nutriscoreGrade,
    nutriscoreScore,
    nutriments,
    ingredientsText,
    imageBase64,
    source,
  } = body;

  if (!ingredientsText && !imageBase64) {
    return c.json({ error: "Text or image required" }, 400);
  }

  let rawText = ingredientsText;
  let mlData: any;

  try {
    // If photo → OCR + analysis in one ML call
    if (imageBase64 && !rawText) {
      mlData = await callMLImage(imageBase64);
      rawText = mlData["extract_text"];
    } else {
      // Text (or text + image, prefer given text) → analyze directly
      mlData = await callML(rawText);
    }
  } catch (e: any) {
    return c.json({ error: e.message || "ML analysis failed" }, 502);
  }

  if (!rawText) return c.json({ error: "Could not extract text" }, 400);

  // Save the FULL manually-entered form (no OFC data)
  const scores = buildScores(mlData);
  const product = await Product.create({
    barcode: barcode || null,
    name: productName || "Unknown Product",
    brand: brand || null,
    category: category || null,
    imageUrl: imageUrl || null,
    source: source || (imageBase64 && !ingredientsText ? "manual_ocr" : "manual_text"),
    servingSize: servingSize || null,
    allergens: allergens || null,
    novaGroup: novaGroup ?? null,
    nutriscoreGrade: nutriscoreGrade || null,
    nutriscoreScore: nutriscoreScore ?? null,
    nutriments: nutriments || null,
    extractedText: rawText,
    structuredIngredients: structuredFromML(mlData),
    analysis: buildAnalysis(mlData),
    scores,
    verdict: getVerdictFromScore(scores.overall),
    alternatives: [],
    timesScanned: 1,
    createdBy: new mongoose.Types.ObjectId(me.id),
    updatedBy: new mongoose.Types.ObjectId(me.id),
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
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  const res = await fetch(`${ML_URL}/api/analyze-text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ingredients_text: ingredientsText }),
    signal: controller.signal,
  });
  clearTimeout(timeout);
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

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);
  const res = await fetch(`${ML_URL}/api/analyze-label`, {
    method: "POST",
    body: form,
    signal: controller.signal,
  });
  clearTimeout(timeout);
  const data: any = await res.json();
  if (data.status === "error") {
    throw new Error(data.message || "OCR / ML analysis failed");
  }
  return data;
}

/** Map raw ML response → our analysis sub-document (correct field names!) */
function buildAnalysis(ml: any) {
  const d = ml?.analysis ?? ml?.data ?? {};
  return {
    color: d.color ?? "Yellow",
    matchedIngredients: d.matched_ingredients ?? [],
    score: d.score ?? 0,
    unknownIngredients: d.unknown_ingredients ?? [],
  };
}

/** ML returns a single score; build the full breakdown (detailed = 0). */
function buildScores(ml: any) {
  const d = ml?.analysis ?? ml?.data;
  return ml?.scores ?? {
    realness: 0,
    goodness: 0,
    harmness: 0,
    overall: d?.score ?? 0,
  };
}

/** Structured ingredients from ML (uses underscore, not space). */
function structuredFromML(ml: any) {
  return ml?.structured_ingredients ?? ml?.["structured ingredients"] ?? [];
}

/** Teach the ML a new ingredient (so unrecognized items get classified). */
export async function teachMLIngredient(ingredient: {
  name: string;
  category: string;
  penalty?: number;
  bonus?: number;
  reason?: string;
}) {
  const res = await fetch(`${ML_URL}/api/add-ingredient`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ingredient),
  });
  return res.json();
}


/** Create product from OFC + ML data */
async function createProduct(ofcData: any, mlData: any) {
  const scores = buildScores(mlData);
  const analysis = buildAnalysis(mlData);
  const verdict = getVerdictFromScore(scores.overall);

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
    analysis,
    scores,
    verdict,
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

// NOTE: literal routes MUST be declared before the `/:id` catch-all,
// otherwise "/recent" and "/top" get captured by `/:id` and fail ObjectId cast.

// ── Products I added (login required) ──
app.get("/mine", requireAuth, async (c) => {
  const me = c.get("authUser");
  return c.json({
    data: await Product.find({ createdBy: me.id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  });
});

app.get("/all", async (c) => {
  const page = Math.max(1, parseInt(c.req.query("page") || "1", 10) || 1);
  const limit = Math.min(
    200,
    Math.max(1, parseInt(c.req.query("limit") || "40", 10) || 40)
  );
  const [data, total] = await Promise.all([
    Product.find()
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("createdBy", "name email")
      .lean(),
    Product.countDocuments(),
  ]);
  return c.json({
    data,
    total,
    page,
    limit,
    hasMore: page * limit < total,
  });
});

app.get("/recent", async (c) => {
  return c.json({
    data: await Product.find()
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("createdBy", "name email")
      .lean(),
  });
});

// ── PRODUCT AUTOCOMPLETE (for search suggestions) ──
app.get("/autocomplete", async (c) => {
  const query = c.req.query("q")?.toString().trim();
  if (!query || query.length < 2) return c.json({ data: [] });

  const products = await Product.find(
    { $text: { $search: query } },
    { score: { $meta: "textScore" } }
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(8)
    .select("name brand imageUrl barcode scores.overall category _id")
    .lean();

  // Fallback to regex if text search returns nothing
  if (products.length === 0) {
    const regex = new RegExp(query, "i");
    const fallback = await Product.find({
      $or: [{ name: regex }, { brand: regex }],
    })
      .limit(8)
      .select("name brand imageUrl barcode scores.overall category _id")
      .lean();
    return c.json({ data: fallback });
  }

  return c.json({ data: products });
});

app.get("/top", async (c) => {
  return c.json({
    data: await Product.find()
      .sort({ "scores.overall": -1 })
      .limit(10)
      .populate("createdBy", "name email")
      .lean(),
  });
});

app.get("/:id", async (c) => {
  const id = c.req.param("id");
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return c.json({ error: "Not found" }, 404);
  }
  const p = await Product.findById(id).populate("createdBy", "name email");
  if (!p) return c.json({ error: "Not found" }, 404);

  const currentScore = p.scores?.overall || 0;
  const category = p.category;

  // 1) Try same-category products with a higher score
  let alternatives = category
    ? await Product.find({
        _id: { $ne: p._id },
        category,
        "scores.overall": { $gt: currentScore + 5 },
      })
        .sort({ "scores.overall": -1 })
        .limit(4)
        .select("name brand scores.overall imageUrl barcode _id")
        .lean()
    : [];

  // 2) Fallback — any product with a higher score (regardless of category)
  if (alternatives.length === 0) {
    alternatives = await Product.find({
      _id: { $ne: p._id },
      "scores.overall": { $gt: currentScore },
    })
      .sort({ "scores.overall": -1 })
      .limit(4)
      .select("name brand scores.overall imageUrl barcode _id")
      .lean();
  }

  const data = p.toObject();
  data.alternatives = alternatives.map((a: any) => ({
    _id: a._id,
    name: a.name,
    brand: a.brand,
    score: a.scores.overall,
    imageUrl: a.imageUrl,
    barcode: a.barcode,
  }));

  return c.json({ data });
});

// ── EDIT a product ─────────────────────────────────────────────
// Owners + supervisors + admins edit directly. Any other logged-in
// user editing someone else's product gets their changes queued as
// an update request for supervisor review (HTTP 202) instead.
app.patch("/:id", requireAuth, async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id") ?? "";
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return c.json({ error: "Not found" }, 404);
  }

  const body = await c.req.json().catch(() => ({}));
  const update = pickEditable(body);

  if (Object.keys(update).length === 0) {
    return c.json({ error: "No valid fields to update" }, 400);
  }

  const product = await Product.findById(id);
  if (!product) return c.json({ error: "Not found" }, 404);

  const isOwner =
    product.createdBy != null && String(product.createdBy) === me.id;

  if (!isOwner && !isSupervisorOrAdmin(me)) {
    // Not yours → goes to review.
    const dup = await UpdateRequest.findOne({
      product: id,
      requestedBy: me.id,
      status: UpdateStatus.PENDING,
    }).lean();
    if (dup) {
      return c.json(
        { error: "You already have a pending request for this product", data: dup },
        409
      );
    }
    const req = await UpdateRequest.create({
      product: id,
      requestedBy: me.id,
      changes: update,
      reason: typeof body.reason === "string" ? body.reason.trim().slice(0, 1000) || null : null,
    });
    return c.json(
      { data: req, message: "Submitted for supervisor review", submittedForReview: true },
      202
    );
  }

  Object.assign(product, update);
  product.updatedBy = new mongoose.Types.ObjectId(me.id);
  await product.save();

  return c.json({ data: product, message: "Updated" });
});

// ── DELETE a product — owner or supervisor/admin only ──
app.delete("/:id", requireAuth, async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id") ?? "";
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return c.json({ error: "Not found" }, 404);
  }

  const product = await Product.findById(id);
  if (!product) return c.json({ error: "Not found" }, 404);

  const isOwner =
    product.createdBy != null && String(product.createdBy) === me.id;
  if (!isOwner && !isSupervisorOrAdmin(me)) {
    return c.json(
      { error: "Only the owner or a supervisor can delete this product. You can raise a ticket about it instead." },
      403
    );
  }

  await product.deleteOne();
  return c.json({ message: "Product deleted" });
});

// ── ML RECOMMENDATIONS for a product ────────────────────────────
// Calls the ML model's /api/recommend-products endpoint to get
// personalized healthier alternatives based on the product & default profile.
app.post("/:id/recommend", async (c) => {
  const id = c.req.param("id");
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return c.json({ error: "Not found" }, 404);
  }
  const p = await Product.findById(id);
  if (!p) return c.json({ error: "Not found" }, 404);

  const userProfile = {
    goal: "Weight Loss",
    diet: "Vegetarian",
    medical_conditions: [] as string[],
    allergies: (p.allergens || []) as string[],
  };

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(`${ML_URL}/api/recommend-products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product: {
          product_name: p.name,
          score: p.scores?.overall || 0,
          matched_ingredients: p.analysis?.matchedIngredients || [],
        },
        user_profile: userProfile,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const data: any = await res.json();
    return c.json({ data });
  } catch (e: any) {
    return c.json({ error: e.message || "ML recommendation failed" }, 502);
  }
});

// ── ML RECOMMENDATIONS for a guest user (exercise + food) ───────
app.post("/recommendations", async (c) => {
  const profile = await c.req.json();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    const res = await fetch(`${ML_URL}/api/recommendations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    const data: any = await res.json();
    if (data.status === "error" || data.status === "fail") {
      return c.json({ error: data.message || "Recommendation failed" }, 400);
    }
    return c.json(data);
  } catch (e: any) {
    return c.json({ error: e.message || "ML recommendation failed" }, 502);
  }
});

// ── RE-ANALYZE a product ─────────────────────────────────────────
// Re-runs the ML model on the product's stored ingredient text. Useful
// after teaching a new ingredient: the previously "unrecognized" item
// is now classified, so analysis + score get refreshed.
app.post("/:id/reanalyze", async (c) => {
  const id = c.req.param("id");
  if (!/^[a-fA-F0-9]{24}$/.test(id)) {
    return c.json({ error: "Not found" }, 404);
  }

  const product = await Product.findById(id);
  if (!product) return c.json({ error: "Not found" }, 404);

  const text = product.extractedText;
  if (!text) return c.json({ error: "No ingredient text to analyze" }, 400);

  let mlData: any;
  try {
    mlData = await callML(text);
  } catch (e: any) {
    return c.json({ error: e.message || "ML analysis failed" }, 502);
  }

  const scores = buildScores(mlData);
  product.analysis = buildAnalysis(mlData) as any;

  // Don't touch structuredIngredients — it comes from Open Food Facts with
  // proper percent_estimate values. ML's structured_ingredients re-parses
  // raw text differently and loses all percentage data.

  product.scores = scores as any;
  product.verdict = getVerdictFromScore(scores.overall);
  await product.save();

  return c.json({ data: product, message: "Re-analyzed" });
});

export default app;
