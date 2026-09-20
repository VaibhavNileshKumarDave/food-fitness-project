// ═══════════════════════════════════════════════════════
// FILE: src/routes/auth.ts
// POST /api/auth/register | POST /api/auth/login
// GET  /api/auth/me      | PATCH /api/auth/me
// New registrations are ALWAYS role "user" — elevation happens
// via PATCH /api/users/:id/role (administrators only).
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import { User, Role } from "../models/user";
import { requireAuth } from "../middleware/auth";
import {
  hashPassword,
  verifyPassword,
  signToken,
  validateEmail,
  validatePassword,
  validateName,
} from "../utils/auth";

const app = new Hono();

// ── Simple in-memory login/register rate limit (per IP) ──
const attempts = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 20;
const WINDOW_MS = 5 * 60 * 1000;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now > rec.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  rec.count += 1;
  return rec.count > LIMIT;
}

function clientIp(c: { req: { header(n: string): string | undefined } }): string {
  return c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

// ── POST /api/auth/register ──
app.post("/register", async (c) => {
  if (rateLimited(clientIp(c))) {
    return c.json({ error: "Too many attempts. Try again later." }, 429);
  }
  const body = await c.req.json().catch(() => ({}));

  const nameErr = validateName(body.name);
  const emailErr = validateEmail(body.email);
  const passErr = validatePassword(body.password);
  if (nameErr || emailErr || passErr) {
    return c.json({ error: nameErr || emailErr || passErr }, 400);
  }

  const email = String(body.email).trim().toLowerCase();
  const existing = await User.findOne({ email }).lean();
  if (existing) {
    return c.json({ error: "An account with this email already exists" }, 409);
  }

  const user = await User.create({
    name: String(body.name).trim(),
    email,
    passwordHash: await hashPassword(String(body.password)),
    role: Role.USER, // ← never trust client-supplied role
  });

  const token = await signToken(String(user._id), user.role);
  return c.json(
    { token, user: user.toSafeJSON(), message: "Account created" },
    201
  );
});

// ── POST /api/auth/login ──
app.post("/login", async (c) => {
  if (rateLimited(clientIp(c))) {
    return c.json({ error: "Too many attempts. Try again later." }, 429);
  }
  const body = await c.req.json().catch(() => ({}));

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || typeof body.password !== "string") {
    return c.json({ error: "Email and password are required" }, 400);
  }

  // Generic message — don't reveal whether the email exists.
  const invalid = () => c.json({ error: "Invalid email or password" }, 401);

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user) return invalid();
  if (!user.isActive) {
    return c.json({ error: "Account deactivated. Contact an administrator." }, 403);
  }
  const ok = await verifyPassword(String(body.password), user.passwordHash);
  if (!ok) return invalid();

  const token = await signToken(String(user._id), user.role);
  return c.json({ token, user: user.toSafeJSON() });
});

// ── GET /api/auth/me ──
app.get("/me", requireAuth, async (c) => {
  const me = c.get("authUser");
  const user = await User.findById(me.id).lean();
  if (!user) return c.json({ error: "Account not found" }, 404);
  const { _id, name, email, role, isActive, createdAt } = user;
  return c.json({ user: { _id, name, email, role, isActive, createdAt } });
});

// ── PATCH /api/auth/me — rename / change password (needs current password) ──
app.patch("/me", requireAuth, async (c) => {
  const me = c.get("authUser");
  const body = await c.req.json().catch(() => ({}));
  const update: Record<string, unknown> = {};

  if (body.name !== undefined) {
    const err = validateName(body.name);
    if (err) return c.json({ error: err }, 400);
    update.name = String(body.name).trim();
  }

  if (body.password !== undefined) {
    const err = validatePassword(body.password);
    if (err) return c.json({ error: err }, 400);
    if (typeof body.currentPassword !== "string") {
      return c.json({ error: "Current password is required to set a new one" }, 400);
    }
    const user = await User.findById(me.id).select("+passwordHash");
    if (!user) return c.json({ error: "Account not found" }, 404);
    const ok = await verifyPassword(String(body.currentPassword), user.passwordHash);
    if (!ok) return c.json({ error: "Current password is incorrect" }, 401);
    update.passwordHash = await hashPassword(String(body.password));
  }

  if (Object.keys(update).length === 0) {
    return c.json({ error: "Nothing to update" }, 400);
  }

  const updated = await User.findByIdAndUpdate(me.id, update, { new: true });
  if (!updated) return c.json({ error: "Account not found" }, 404);
  return c.json({ user: updated.toSafeJSON(), message: "Profile updated" });
});

export default app;
