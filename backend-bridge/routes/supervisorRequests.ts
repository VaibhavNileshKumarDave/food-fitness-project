// ═══════════════════════════════════════════════════════
// FILE: src/routes/supervisorRequests.ts
// Supervisor applications.
//  POST  /api/supervisor-requests         apply (PUBLIC — footer link)
//  GET   /api/supervisor-requests         list (administrators)
//  PATCH /api/supervisor-requests/:id/review  approve|reject (administrators)
// Approve creates a real supervisor account from the stored hash.
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import mongoose from "mongoose";
import { SupervisorRequest, SupervisorRequestStatus } from "../models/supervisorRequest";
import { User, Role } from "../models/user";
import { requireAuth, requireRole } from "../middleware/auth";
import {
  hashPassword,
  validateEmail,
  validatePassword,
  validateName,
} from "../utils/auth";

const app = new Hono();

// Stricter rate limit for public applications (per IP)
const attempts = new Map<string, { count: number; resetAt: number }>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now > rec.resetAt) {
    attempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return false;
  }
  rec.count += 1;
  return rec.count > 5;
}

// ── POST /api/supervisor-requests — public application ──
app.post("/", async (c) => {
  const ip = c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return c.json({ error: "Too many applications. Try again later." }, 429);
  }
  const body = await c.req.json().catch(() => ({}));

  const nameErr = validateName(body.name);
  const emailErr = validateEmail(body.email);
  const passErr = validatePassword(body.password);
  if (nameErr || emailErr || passErr) {
    return c.json({ error: nameErr || emailErr || passErr }, 400);
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 10 || message.length > 2000) {
    return c.json({ error: "Tell us why (10–2000 characters)" }, 400);
  }

  const email = String(body.email).trim().toLowerCase();

  // Already a user? Just log in — no need to apply.
  const existingUser = await User.findOne({ email }).lean();
  if (existingUser) {
    return c.json({ error: "This email already has an account. Please log in." }, 409);
  }
  const pending = await SupervisorRequest.findOne({
    email,
    status: SupervisorRequestStatus.PENDING,
  }).lean();
  if (pending) {
    return c.json({ error: "You already have a pending application. Please wait for review." }, 409);
  }

  const str = (v: unknown, max: number) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;

  await SupervisorRequest.create({
    name: String(body.name).trim(),
    email,
    passwordHash: await hashPassword(String(body.password)),
    organization: str(body.organization, 200),
    experience: str(body.experience, 2000),
    message: message.slice(0, 2000),
  });

  return c.json(
    { message: "Application sent. An administrator will review it soon." },
    201
  );
});

// ── Everything below is administrators-only ──
app.use(requireAuth);
app.use(requireRole(Role.ADMINISTRATOR));

// ── GET /api/supervisor-requests?status= ──
app.get("/", async (c) => {
  const status = c.req.query("status");
  const filter: Record<string, unknown> = {};
  if (
    status &&
    Object.values(SupervisorRequestStatus).includes(status as SupervisorRequestStatus)
  ) {
    filter.status = status;
  }
  const reqs = await SupervisorRequest.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("reviewedBy", "name email")
    .lean();
  // passwordHash is select:false → never leaves the server
  return c.json({ data: reqs });
});

// ── PATCH /api/supervisor-requests/:id/review ──
app.patch("/:id/review", async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id") ?? "";
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);

  const body = await c.req.json().catch(() => ({}));
  if (!["approve", "reject"].includes(body.decision)) {
    return c.json({ error: 'decision must be "approve" or "reject"' }, 400);
  }

  const req = await SupervisorRequest.findById(id).select("+passwordHash");
  if (!req) return c.json({ error: "Not found" }, 404);
  if (req.status !== SupervisorRequestStatus.PENDING) {
    return c.json({ error: `Already ${req.status}` }, 409);
  }

  if (body.decision === "approve") {
    // Race guard: someone may have registered since applying.
    const taken = await User.findOne({ email: req.email }).lean();
    if (taken) {
      return c.json({ error: "This email already has an account now." }, 409);
    }
    await User.create({
      name: req.name,
      email: req.email,
      passwordHash: req.passwordHash,
      role: Role.SUPERVISOR,
    });
    req.status = SupervisorRequestStatus.APPROVED;
  } else {
    req.status = SupervisorRequestStatus.REJECTED;
  }

  req.reviewedBy = new mongoose.Types.ObjectId(me.id);
  req.reviewNote =
    typeof body.note === "string" ? body.note.trim().slice(0, 1000) || null : null;
  req.reviewedAt = new Date();
  await req.save();

  const out = req.toObject() as unknown as Record<string, unknown>;
  delete out.passwordHash;
  return c.json({ data: out, message: `Application ${req.status}` });
});

export default app;
