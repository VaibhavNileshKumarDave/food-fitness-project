// ═══════════════════════════════════════════════════
// FILE: src/routes/product.ts
// ═══════════════════════════════════════════════════

import { Hono } from "hono";
import Product, { getVerdict } from "../models/product";

const app = new Hono();

// Save analyzed product
app.post("/", async (c) => {
  const body = await c.req.json();
  
  const product = await Product.create({
    ...body,
    scores: body.scores || { realness: 0, goodness: 0, harmness: 0, overall: body.analysis?.score || 0 },
    verdict: getVerdict(body.analysis?.score || 0),
  });
  
  return c.json({ data: product });
});

// Get by ID
app.get("/:id", async (c) => {
  const product = await Product.findById(c.req.param("id"));
  if (!product) return c.json({ error: "Not found" }, 404);
  return c.json({ data: product });
});

// Search by name
app.get("/search", async (c) => {
  const q = c.req.query("q") as string;
  if (!q) return c.json({ error: "Query required" }, 400);
  const products = await Product.find({ name: new RegExp(q, "i") }).limit(10);
  return c.json({ data: products });
});

// Get by barcode
app.get("/barcode/:code", async (c) => {
  const product = await Product.findOne({ barcode: c.req.param("code") });
  if (!product) return c.json({ error: "Not found" }, 404);
  return c.json({ data: product });
});

// Get top products
app.get("/top", async (c) => {
  const products = await Product.find().sort({ "scores.overall": -1 }).limit(10);
  return c.json({ data: products });
});

// Get recent scans
app.get("/recent", async (c) => {
  const products = await Product.find().sort({ createdAt: -1 }).limit(20);
  return c.json({ data: products });
});

export default app;
