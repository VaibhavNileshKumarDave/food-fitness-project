// ═══════════════════════════════════════════════════════
// FILE: src/routes/updates.ts
// Product update requests (review queue).
//  POST   /api/updates          propose an edit (any logged-in user)
//  GET    /api/updates/mine     my requests + their status
//  GET    /api/updates/pending  review queue (supervisor/admin)
//  GET    /api/updates          all, ?status= (supervisor/admin)
//  GET    /api/updates/:id      view one (requester / supervisor / admin)
//  PATCH  /api/updates/:id/review  approve|reject (supervisor/admin)
// Approve applies the whitelisted changes straight onto the product.
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import mongoose from "mongoose";
import { Product } from "../models/products";
import { UpdateRequest, UpdateStatus } from "../models/updateRequest";
import { Role } from "../models/user";
import { requireAuth, requireRole, isSupervisorOrAdmin } from "../middleware/auth";
import { pickEditable } from "../utils/productEdit";

const app = new Hono();
app.use(requireAuth);

const REVIEWER = requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR);

function canEditDirectly(me: { id: string; role: Role }, product: { createdBy?: unknown }): boolean {
  if (isSupervisorOrAdmin(me)) return true;
  if (!product.createdBy) return false; // legacy/community product → review only
  return String(product.createdBy) === me.id;
}

// ── POST /api/updates — propose an edit ──
app.post("/", async (c) => {
  const me = c.get("authUser");
  const body = await c.req.json().catch(() => ({}));
  const { productId, changes: rawChanges, reason } = body;

  if (!mongoose.isValidObjectId(productId)) {
    return c.json({ error: "Valid productId is required" }, 400);
  }
  const product = await Product.findById(productId);
  if (!product) return c.json({ error: "Product not found" }, 404);

  const changes = pickEditable(rawChanges && typeof rawChanges === "object" ? rawChanges : {});
  if (Object.keys(changes).length === 0) {
    return c.json({ error: "No valid fields to update" }, 400);
  }

  // Owners / supervisors / admins don't need review — apply immediately.
  if (canEditDirectly(me, product)) {
    Object.assign(product, changes);
    product.updatedBy = new mongoose.Types.ObjectId(me.id);
    await product.save();
    return c.json({ applied: true, data: product, message: "Updated" });
  }

  const dup = await UpdateRequest.findOne({
    product: productId,
    requestedBy: me.id,
    status: UpdateStatus.PENDING,
  }).lean();
  if (dup) {
    return c.json({ error: "You already have a pending request for this product", data: dup }, 409);
  }

  const req = await UpdateRequest.create({
    product: productId,
    requestedBy: me.id,
    changes,
    reason: typeof reason === "string" ? reason.trim().slice(0, 1000) || null : null,
  });
  return c.json({ applied: false, data: req, message: "Submitted for supervisor review" }, 201);
});

// ── GET /api/updates/mine ──
app.get("/mine", async (c) => {
  const me = c.get("authUser");
  const reqs = await UpdateRequest.find({ requestedBy: me.id })
    .sort({ createdAt: -1 })
    .populate("product", "name brand imageUrl")
    .lean();
  return c.json({ data: reqs });
});

// ── GET /api/updates/pending — the review queue ──
app.get("/pending", REVIEWER, async (c) => {
  const reqs = await UpdateRequest.find({ status: UpdateStatus.PENDING })
    .sort({ createdAt: 1 }) // oldest first — fair queue
    .populate("product", "name brand category imageUrl")
    .populate("requestedBy", "name email")
    .lean();
  return c.json({ data: reqs, count: reqs.length });
});

// ── GET /api/updates?status= ──
app.get("/", REVIEWER, async (c) => {
  const status = c.req.query("status");
  const filter: Record<string, unknown> = {};
  if (status && Object.values(UpdateStatus).includes(status as UpdateStatus)) {
    filter.status = status;
  }
  const reqs = await UpdateRequest.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("product", "name brand category imageUrl")
    .populate("requestedBy", "name email")
    .populate("reviewedBy", "name email")
    .lean();
  return c.json({ data: reqs });
});

// ── GET /api/updates/:id ──
app.get("/:id", async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id");
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);

  const req = await UpdateRequest.findById(id)
    .populate("product", "name brand category imageUrl")
    .populate("requestedBy", "name email")
    .populate("reviewedBy", "name email")
    .lean();
  if (!req) return c.json({ error: "Not found" }, 404);

  const isOwner = String(req.requestedBy) === me.id || String((req.requestedBy as unknown as { _id: unknown })._id) === me.id;
  if (!isOwner && !isSupervisorOrAdmin(me)) {
    return c.json({ error: "Forbidden" }, 403);
  }
  return c.json({ data: req });
});

// ── PATCH /api/updates/:id/review — approve | reject ──
app.patch("/:id/review", REVIEWER, async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id");
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);

  const body = await c.req.json().catch(() => ({}));
  if (!["approve", "reject"].includes(body.decision)) {
    return c.json({ error: 'decision must be "approve" or "reject"' }, 400);
  }

  const req = await UpdateRequest.findById(id);
  if (!req) return c.json({ error: "Not found" }, 404);
  if (req.status !== UpdateStatus.PENDING) {
    return c.json({ error: `Already ${req.status}` }, 409);
  }
  // Can't review your own proposal — separation of duties.
  if (String(req.requestedBy) === me.id) {
    return c.json({ error: "You cannot review your own request" }, 403);
  }

  if (body.decision === "approve") {
    const product = await Product.findById(req.product);
    if (!product) return c.json({ error: "Product no longer exists" }, 404);
    const changes = pickEditable((req.changes || {}) as Record<string, unknown>);
    Object.assign(product, changes);
    product.updatedBy = new mongoose.Types.ObjectId(me.id);
    await product.save();
    req.status = UpdateStatus.APPROVED;
  } else {
    req.status = UpdateStatus.REJECTED;
  }

  req.reviewedBy = new mongoose.Types.ObjectId(me.id);
  req.reviewNote =
    typeof body.note === "string" ? body.note.trim().slice(0, 1000) || null : null;
  req.reviewedAt = new Date();
  await req.save();

  return c.json({ data: req, message: `Request ${req.status}` });
});

export default app;
