// ═══════════════════════════════════════════════════════
// FILE: src/routes/ingredients.ts
// Ingredient management — supervisors & admins only
// GET  /api/ingredients              list all (with filters)
// GET  /api/ingredients/stats        analytics
// GET  /api/ingredients/:name        get one
// POST /api/ingredients              add new (supervisor+)
// PATCH /api/ingredients/:name       update (supervisor+)
// DELETE /api/ingredients/:name      delete (admin only)
// PATCH /api/ingredients/:name/review approve/reject (admin only)
// Uses ML schema: category, bonus, penalty, reason
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import { requireAuth, requireRole } from "../middleware/auth";
import { Role } from "../models/user";
import {
  getAllIngredients,
  getIngredient,
  addIngredient,
  updateIngredient,
  deleteIngredient,
  reviewIngredient,
  getIngredientStats,
  IngredientEntry,
} from "../services/ingredient.service";

const app = new Hono();

// All routes require authentication
app.use(requireAuth);

// ── GET /api/ingredients/stats — analytics (supervisor+) ──
app.get("/stats", requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR), async (c) => {
  const stats = await getIngredientStats();
  return c.json({ data: stats });
});

// ── GET /api/ingredients — list with filters ──
app.get("/", requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR), async (c) => {
  const category = c.req.query("category"); // good|neutral|harmful|warning
  const status = c.req.query("status");     // approved|pending|rejected
  const search = c.req.query("search");     // text search
  const limit = parseInt(c.req.query("limit") || "100");
  const offset = parseInt(c.req.query("offset") || "0");

  const db = await getAllIngredients();
  let entries = Object.entries(db);

  if (category) {
    entries = entries.filter(([, entry]) => entry.category === category);
  }
  if (status) {
    entries = entries.filter(([, entry]) => entry._meta?.status === status);
  }
  if (search) {
    const q = search.toLowerCase();
    entries = entries.filter(([name, entry]) =>
      name.includes(q) || entry.reason.toLowerCase().includes(q)
    );
  }

  // Sort: pending first, then by name
  entries.sort((a, b) => {
    const sa = a[1]._meta?.status === "pending" ? 0 : 1;
    const sb = b[1]._meta?.status === "pending" ? 0 : 1;
    if (sa !== sb) return sa - sb;
    return a[0].localeCompare(b[0]);
  });

  const total = entries.length;
  const paginated = entries.slice(offset, offset + limit);

  const data = paginated.map(([name, entry]) => ({
    name,
    displayName: name.charAt(0).toUpperCase() + name.slice(1),
    ...entry,
  }));

  return c.json({ data, total, limit, offset });
});

// ── GET /api/ingredients/:name ──
app.get("/:name", requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR), async (c) => {
  const name = decodeURIComponent(c.req.param("name"));
  const entry = await getIngredient(name);
  if (!entry) return c.json({ error: "Not found" }, 404);
  return c.json({ data: { name, displayName: name.charAt(0).toUpperCase() + name.slice(1), ...entry } });
});

// ── POST /api/ingredients — add new ──
app.post("/", requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR), async (c) => {
  const me = c.get("authUser");
  const body = await c.req.json();

  const name = typeof body.name === "string" ? body.name.trim().toLowerCase() : "";
  if (!name || name.length < 2) return c.json({ error: "Name required (min 2 chars)" }, 400);

  const category = body.category;
  if (!["good", "neutral", "harmful", "warning"].includes(category)) {
    return c.json({ error: 'Category must be "good", "neutral", "harmful", or "warning"' }, 400);
  }

  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  if (!reason || reason.length < 10) {
    return c.json({ error: "Reason required (min 10 chars)" }, 400);
  }

  const entry: IngredientEntry = {
    category,
    reason,
  };

  if (category === "good") {
    const bonus = typeof body.bonus === "number" ? body.bonus : 5;
    if (bonus < 0 || bonus > 20) return c.json({ error: "Bonus must be 0-20" }, 400);
    entry.bonus = bonus;
  } else {
    const penalty = typeof body.penalty === "number" ? body.penalty : 5;
    if (penalty < 0 || penalty > 20) return c.json({ error: "Penalty must be 0-20" }, 400);
    entry.penalty = penalty;
  }

  try {
    const created = await addIngredient(name, entry, me.id);
    return c.json({ data: { name, ...created }, message: "Ingredient added" }, 201);
  } catch (e: any) {
    return c.json({ error: e.message }, 409);
  }
});

// ── PATCH /api/ingredients/:name — update ──
app.patch("/:name", requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR), async (c) => {
  const me = c.get("authUser");
  const name = decodeURIComponent(c.req.param("name"));
  const body = await c.req.json();

  const updates: Partial<IngredientEntry> = {};

  if (body.category && ["good", "neutral", "harmful", "warning"].includes(body.category)) {
    updates.category = body.category;
  }
  if (body.reason && typeof body.reason === "string" && body.reason.trim().length >= 10) {
    updates.reason = body.reason.trim();
  }
  if (body.bonus !== undefined && typeof body.bonus === "number") {
    if (body.bonus < 0 || body.bonus > 20) return c.json({ error: "Bonus must be 0-20" }, 400);
    updates.bonus = body.bonus;
  }
  if (body.penalty !== undefined && typeof body.penalty === "number") {
    if (body.penalty < 0 || body.penalty > 20) return c.json({ error: "Penalty must be 0-20" }, 400);
    updates.penalty = body.penalty;
  }

  if (Object.keys(updates).length === 0) {
    return c.json({ error: "No valid fields to update" }, 400);
  }

  try {
    const updated = await updateIngredient(name, updates, me.id);
    return c.json({ data: { name, ...updated }, message: "Ingredient updated" });
  } catch (e: any) {
    return c.json({ error: e.message }, 404);
  }
});

// ── DELETE /api/ingredients/:name — admin only ──
app.delete("/:name", requireRole(Role.ADMINISTRATOR), async (c) => {
  const name = decodeURIComponent(c.req.param("name"));
  try {
    await deleteIngredient(name);
    return c.json({ message: "Ingredient deleted" });
  } catch (e: any) {
    return c.json({ error: e.message }, 404);
  }
});

// ── PATCH /api/ingredients/:name/review — admin only ──
app.patch("/:name/review", requireRole(Role.ADMINISTRATOR), async (c) => {
  const me = c.get("authUser");
  const name = decodeURIComponent(c.req.param("name"));
  const body = await c.req.json();

  if (!["approve", "reject"].includes(body.decision)) {
    return c.json({ error: 'Decision must be "approve" or "reject"' }, 400);
  }

  try {
    const reviewed = await reviewIngredient(name, body.decision, me.id, body.note);
    return c.json({ data: { name, ...reviewed }, message: `Ingredient ${body.decision}d` });
  } catch (e: any) {
    return c.json({ error: e.message }, 404);
  }
});

export default app;