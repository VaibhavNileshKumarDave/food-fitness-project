// ═══════════════════════════════════════════════════════
// FILE: src/routes/users.ts
// User management — ADMINISTRATORS only.
// Supervisors are managed here too (role changes, activation).
// Every route below requires the administrator role.
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import mongoose from "mongoose";
import { User, Role, ROLES } from "../models/user";
import { Product } from "../models/products";
import { UpdateRequest } from "../models/updateRequest";
import { Complaint } from "../models/complaint";
import { requireAuth, requireRole } from "../middleware/auth";

const app = new Hono();

app.use(requireAuth);
app.use(requireRole(Role.ADMINISTRATOR));

// ── GET /api/users?role=&q=&page=&limit= ──
app.get("/", async (c) => {
  const role = c.req.query("role");
  const q = (c.req.query("q") || "").trim();
  const page = Math.max(1, Number(c.req.query("page")) || 1);
  const limit = Math.min(100, Math.max(1, Number(c.req.query("limit")) || 20));

  const filter: Record<string, unknown> = {};
  if (role && (ROLES as string[]).includes(role)) filter.role = role;
  if (q) {
    filter.$or = [
      { name: new RegExp(q, "i") },
      { email: new RegExp(q, "i") },
    ];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return c.json({
    data: users.map(({ _id, name, email, role: r, isActive, createdAt }) => ({
      _id, name, email, role: r, isActive, createdAt,
    })),
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  });
});

// ── GET /api/users/:id — detail + activity summary ──
app.get("/:id", async (c) => {
  const id = c.req.param("id");
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);

  const user = await User.findById(id).lean();
  if (!user) return c.json({ error: "Not found" }, 404);

  const [productsAdded, requestsMade, reviewsDone, complaintsRaised] = await Promise.all([
    Product.countDocuments({ createdBy: id }),
    UpdateRequest.countDocuments({ requestedBy: id }),
    UpdateRequest.countDocuments({ reviewedBy: id }),
    Complaint.countDocuments({ raisedBy: id }),
  ]);

  const { _id, name, email, role, isActive, createdAt, updatedAt } = user;
  return c.json({
    data: { _id, name, email, role, isActive, createdAt, updatedAt },
    activity: { productsAdded, requestsMade, reviewsDone, complaintsRaised },
  });
});

// ── PATCH /api/users/:id/role — change role (incl. supervisor management) ──
app.patch("/:id/role", async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id");
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);
  if (id === me.id) {
    return c.json({ error: "You cannot change your own role" }, 400);
  }

  const body = await c.req.json().catch(() => ({}));
  if (!(ROLES as string[]).includes(body.role)) {
    return c.json({ error: `Role must be one of: ${ROLES.join(", ")}` }, 400);
  }

  const updated = await User.findByIdAndUpdate(id, { role: body.role }, { new: true }).lean();
  if (!updated) return c.json({ error: "Not found" }, 404);
  const { _id, name, email, role, isActive } = updated;
  return c.json({ data: { _id, name, email, role, isActive }, message: "Role updated" });
});

// ── PATCH /api/users/:id/status — activate / deactivate ──
app.patch("/:id/status", async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id");
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);
  if (id === me.id) {
    return c.json({ error: "You cannot deactivate your own account" }, 400);
  }

  const body = await c.req.json().catch(() => ({}));
  if (typeof body.isActive !== "boolean") {
    return c.json({ error: "isActive (boolean) is required" }, 400);
  }

  const updated = await User.findByIdAndUpdate(id, { isActive: body.isActive }, { new: true }).lean();
  if (!updated) return c.json({ error: "Not found" }, 404);
  const { _id, name, email, role, isActive } = updated;
  return c.json({
    data: { _id, name, email, role, isActive },
    message: isActive ? "Account activated" : "Account deactivated",
  });
});

export default app;
