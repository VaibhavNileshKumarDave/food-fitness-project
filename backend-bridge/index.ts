// ═══════════════════════════════════════════════════
// FILE: src/index.ts
// ═══════════════════════════════════════════════════

import { Hono } from "hono";
import { connectDB } from "./config/db";
import productRoutes, { teachMLIngredient } from "./routes/product";
import authRoutes from "./routes/auth";
import usersRoutes from "./routes/users";
import updatesRoutes from "./routes/updates";
import complaintsRoutes from "./routes/complaints";
import analyticsRoutes from "./routes/analytics";
import supervisorRequestsRoutes from "./routes/supervisorRequests";
import ingredientRoutes from "./routes/ingredients";
import { requireAuth, requireRole } from "./middleware/auth";
import { Role } from "./models/user";
import { classifyAndSaveMany } from "./services/ai.service.new";
import { mlFetch } from "./config/ml";

const app = new Hono();

// CORS — allow the frontend (Vercel production + Vite dev server) to call this API.
// CORS_ORIGIN may be "*" (default) or a comma-separated list of allowed origins.
let CORS_ORIGINS = (process.env.CORS_ORIGIN || "*")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Safety net: a leftover CORS_ORIGIN=http://localhost:5173 in the Render
// dashboard must not lock out the real frontend.
const onRender = Boolean(process.env.RENDER) || process.env.NODE_ENV === "production";
if (
  onRender &&
  CORS_ORIGINS.length > 0 &&
  CORS_ORIGINS.every((o) => /localhost|127\.0\.0\.1/.test(o))
) {
  CORS_ORIGINS = ["*"];
}
app.use("*", async (c, next) => {
  const origin = c.req.header("Origin");
  const allowAll = CORS_ORIGINS.includes("*");
  const allowed =
    allowAll
      ? origin || "*"
      : origin && CORS_ORIGINS.includes(origin)
      ? origin
      : CORS_ORIGINS[0] || "*";
  c.header("Access-Control-Allow-Origin", allowed);
  c.header("Vary", "Origin");
  c.header("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  c.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  c.header("Access-Control-Max-Age", "86400");
  c.header("X-Content-Type-Options", "nosniff");
  if (c.req.method === "OPTIONS") return c.body(null, 204);
  await next();
});

// Routes
app.route("/api/product", productRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/users", usersRoutes);
app.route("/api/updates", updatesRoutes);
app.route("/api/complaints", complaintsRoutes);
app.route("/api/analytics", analyticsRoutes);
app.route("/api/supervisor-requests", supervisorRequestsRoutes);
app.route("/api/ingredients", ingredientRoutes);

// Teach the ML a new ingredient — supervisors & admins only.
app.post(
  "/api/add-ingredient",
  requireAuth,
  requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR),
  async (c) => {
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
// Any logged-in user may contribute — the UI tells every visitor to do this
// after logging in, and each entry records who added it. Staff can still
// review/edit/delete the result from the ingredient dashboard.
app.post(
  "/api/classify-ingredient",
  requireAuth,
  async (c) => {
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
    const entries = await classifyAndSaveMany(names, c.get("authUser"));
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

// ── Proxy: AI Workout Recommendations (ML service) ───────────────
// The frontend used to call the ML server directly from the browser,
// which failed with "NetworkError" because the Flask service sends no
// CORS headers. Route it through the bridge (same-origin) instead,
// exactly like every other ML call in this app.
app.post("/api/workout-recommendation", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  if (!body || typeof body !== "object" || Object.keys(body).length === 0) {
    return c.json({ status: "error", message: "No JSON payload provided" }, 400);
  }
  try {
    const res = await mlFetch("/api/workout-recommendation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      timeoutMs: 90_000,
    });
    const data: any = await res.json().catch(() => null);
    if (!res.ok && data && data.status === "error") {
      return c.json(data, res.status);
    }
    if (!res.ok) {
      return c.json(
        { status: "error", message: data?.message || "Workout recommendation failed" },
        res.status || 502
      );
    }
    return c.json(data);
  } catch (e: any) {
    return c.json(
      { status: "error", message: e.message || "ML workout service unreachable" },
      502
    );
  }
});

// Start
const PORT = Number(process.env.PORT) || 3000;
connectDB().then(() => {
  console.log(`🚀 Server running on port ${PORT}`);
  Bun.serve({ fetch: app.fetch, port: PORT, idleTimeout: 120 });
  // Keep the process alive
  process.stdin.resume();
});
