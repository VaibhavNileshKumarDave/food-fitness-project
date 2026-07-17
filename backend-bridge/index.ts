// ═══════════════════════════════════════════════════
// FILE: src/index.ts
// ═══════════════════════════════════════════════════

import { Hono } from "hono";
import { connectDB } from "./config/db";
import productRoutes, { teachMLIngredient } from "./routes/product";
import { classifyAndSaveMany } from "./services/ai.service.new";

const app = new Hono();

// CORS — allow the frontend (Vite dev server) to call this API
const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "*";
app.use("*", async (c, next) => {
  c.header("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  c.header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
  c.header("Access-Control-Allow-Headers", "Content-Type");
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});

// Routes
app.route("/api/product", productRoutes);

// Teach the ML a new ingredient (manual category — used by the Teach AI panel)
app.post("/api/add-ingredient", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  if (!body.name || !body.category) {
    return c.json({ status: "error", message: "name and category required" }, 400);
  }
  try {
    const result = await teachMLIngredient(body);
    return c.json(result);
  } catch (e: any) {
    return c.json({ status: "error", message: e.message || "ML unreachable" }, 502);
  }
});

// Auto-classify ingredients with AI (OpenRouter, Node). Accepts a list of
// names and classifies them ALL in one request, writing them into the ML
// ingredient DB (hot-reloaded on next analysis). No category needed.
app.post("/api/classify-ingredient", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const names: string[] = Array.isArray(body.names)
    ? body.names
    : body.name
    ? [body.name]
    : [];
  if (names.length === 0) {
    return c.json({ status: "error", message: "names required" }, 400);
  }
  try {
    const entries = await classifyAndSaveMany(names);
    if (Object.keys(entries).length === 0) {
      return c.json(
        {
          status: "error",
          message: "AI could not classify these ingredients (check OPENROUTER_API_KEY).",
        },
        502
      );
    }
    return c.json({
      status: "success",
      message: `AI classified ${Object.keys(entries).length} ingredient(s)`,
      ingredients: entries,
    });
  } catch (e: any) {
    return c.json({ status: "error", message: e.message || "Classification failed" }, 502);
  }
});

// Health check
app.get("/api/health", (c) => c.json({ status: "ok" }));

// Start
connectDB().then(() => {
  console.log("🚀 Server running on http://localhost:3000");
  Bun.serve({ fetch: app.fetch, port: 3000 });
});
