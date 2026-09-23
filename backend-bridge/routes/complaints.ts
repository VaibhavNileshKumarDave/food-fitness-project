// ═══════════════════════════════════════════════════════
// FILE: src/routes/complaints.ts
// Tickets → handled by administrators.
//  POST  /api/complaints              raise a ticket (ANYONE - guest or logged in)
//  GET   /api/complaints/mine         my tickets (logged in users only)
//  GET   /api/complaints              all with filters (supervisor read, admin manage)
//  PATCH /api/complaints/:id          handle ticket (administrators only)
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import mongoose from "mongoose";
import { Complaint, ComplaintCategory, ComplaintStatus } from "../models/complaint";
import { UpdateRequest } from "../models/updateRequest";
import { Product } from "../models/products";
import { User, Role } from "../models/user";
import { requireAuth, requireRole, isSupervisorOrAdmin, optionalAuth } from "../middleware/auth";
import { validateEmail, validateName } from "../utils/auth";

const app = new Hono();

// ── POST /api/complaints — raise a ticket (PUBLIC - guest or logged in) ──
app.post("/", optionalAuth, async (c) => {
  const me = c.get("authUser"); // may be null for guests
  const body = await c.req.json().catch(() => ({}));

  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (subject.length < 3 || subject.length > 200) {
    return c.json({ error: "Subject must be 3–200 characters" }, 400);
  }
  if (description.length < 5 || description.length > 5000) {
    return c.json({ error: "Description must be 5–5000 characters" }, 400);
  }

  const category = Object.values(ComplaintCategory).includes(body.category)
    ? body.category
    : ComplaintCategory.OTHER;

  // Guest info (required if not logged in)
  let guestName = me ? null : (typeof body.guestName === "string" ? body.guestName.trim() : "");
  let guestEmail = me ? null : (typeof body.guestEmail === "string" ? body.guestEmail.trim().toLowerCase() : "");

  if (!me) {
    const nameErr = validateName(guestName);
    const emailErr = validateEmail(guestEmail);
    if (nameErr || emailErr) {
      return c.json({ error: nameErr || emailErr }, 400);
    }
  }

  // Related product (optional)
  let relatedProduct = null;
  if (body.relatedProduct) {
    if (!mongoose.isValidObjectId(body.relatedProduct)) {
      return c.json({ error: "Invalid relatedProduct id" }, 400);
    }
    const p = await Product.findById(body.relatedProduct).lean();
    if (!p) return c.json({ error: "Related product not found" }, 404);
    relatedProduct = p._id;
  }

  // Related ingredient (optional - stored as lowercase string)
  let relatedIngredient = null;
  if (body.relatedIngredient) {
    relatedIngredient = String(body.relatedIngredient).trim().toLowerCase();
    if (relatedIngredient.length > 100) relatedIngredient = relatedIngredient.slice(0, 100);
  }

  // Related request (optional - only for logged-in users, must own the request)
  let relatedRequest = null;
  if (body.relatedRequest && me) {
    if (!mongoose.isValidObjectId(body.relatedRequest)) {
      return c.json({ error: "Invalid relatedRequest id" }, 400);
    }
    const r = await UpdateRequest.findById(body.relatedRequest).lean();
    if (!r) return c.json({ error: "Related update request not found" }, 404);
    if (String(r.requestedBy) !== me.id) {
      return c.json({ error: "You can only raise tickets about your own update requests" }, 403);
    }
    relatedRequest = r._id;
  }

  const ticket = await Complaint.create({
    subject,
    description,
    category,
    relatedProduct,
    relatedIngredient,
    relatedRequest,
    raisedBy: me?.id || null,
    guestName,
    guestEmail,
  });
  return c.json({ data: ticket, message: "Ticket raised" }, 201);
});

// ── GET /api/complaints/mine — my tickets (logged in only) ──
app.get("/mine", requireAuth, async (c) => {
  const me = c.get("authUser");
  const tickets = await Complaint.find({ raisedBy: me.id })
    .sort({ createdAt: -1 })
    .populate("relatedProduct", "name brand imageUrl")
    .lean();
  return c.json({ data: tickets });
});

// ── GET /api/complaints — all tickets with filters (supervisor+) ──
app.get("/", requireAuth, requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR), async (c) => {
  const {
    status,
    category,
    raisedBy,
    startDate,
    endDate,
    ingredient,
    productId,
    limit = "100",
    offset = "0",
  } = c.req.query();

  const filter: Record<string, unknown> = {};

  if (status && Object.values(ComplaintStatus).includes(status as ComplaintStatus)) {
    filter.status = status;
  }
  if (category && Object.values(ComplaintCategory).includes(category as ComplaintCategory)) {
    filter.category = category;
  }
  if (raisedBy && mongoose.isValidObjectId(raisedBy)) {
    filter.raisedBy = new mongoose.Types.ObjectId(raisedBy);
  }
  if (ingredient) {
    filter.relatedIngredient = { $regex: ingredient.toLowerCase(), $options: "i" };
  }
  if (productId && mongoose.isValidObjectId(productId)) {
    filter.relatedProduct = new mongoose.Types.ObjectId(productId);
  }
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) (filter.createdAt as Record<string, Date>).$gte = new Date(startDate);
    if (endDate) (filter.createdAt as Record<string, Date>).$lte = new Date(endDate);
  }

  const lim = Math.min(parseInt(limit), 200);
  const off = Math.max(parseInt(offset), 0);

  const [tickets, total] = await Promise.all([
    Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip(off)
      .limit(lim)
      .populate("raisedBy", "name email")
      .populate("relatedProduct", "name brand imageUrl")
      .populate("assignedTo", "name email")
      .populate("resolvedBy", "name email")
      .lean(),
    Complaint.countDocuments(filter),
  ]);

  return c.json({ data: tickets, total, limit: lim, offset: off });
});

// ── GET /api/complaints/stats — complaint analytics (admin) ──
app.get("/stats", requireAuth, requireRole(Role.ADMINISTRATOR), async (c) => {
  const { startDate, endDate } = c.req.query();

  const dateFilter: Record<string, Date> = {};
  if (startDate) dateFilter.$gte = new Date(startDate);
  if (endDate) dateFilter.$lte = new Date(endDate);
  const match = Object.keys(dateFilter).length > 0 ? { createdAt: dateFilter } : {};

  const [byStatus, byCategory, recentTrend, topIngredients] = await Promise.all([
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      { $group: { _id: "$category", count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    Complaint.aggregate([
      { $match: { ...match, relatedIngredient: { $ne: null } } },
      { $group: { _id: "$relatedIngredient", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
  ]);

  return c.json({
    data: {
      byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
      byCategory: byCategory.map((c) => ({ category: c._id, count: c.count })),
      dailyTrend: recentTrend.map((d) => ({ date: d._id, count: d.count })),
      topIngredients: topIngredients.map((i) => ({ ingredient: i._id, complaints: i.count })),
    },
  });
});

// ── PATCH /api/complaints/:id — handle (administrators only) ──
app.patch("/:id", requireAuth, requireRole(Role.ADMINISTRATOR), async (c) => {
  const me = c.get("authUser");
  const id = c.req.param("id");
  if (!mongoose.isValidObjectId(id)) return c.json({ error: "Not found" }, 404);

  const body = await c.req.json().catch(() => ({}));
  const update: Record<string, unknown> = {};

  if (body.status !== undefined) {
    if (!Object.values(ComplaintStatus).includes(body.status)) {
      return c.json({ error: `status must be one of: ${Object.values(ComplaintStatus).join(", ")}` }, 400);
    }
    update.status = body.status;
    if ([ComplaintStatus.RESOLVED, ComplaintStatus.DISMISSED].includes(body.status)) {
      update.resolvedBy = new mongoose.Types.ObjectId(me.id);
      update.resolvedAt = new Date();
    } else {
      update.resolvedBy = null;
      update.resolvedAt = null;
    }
  }
  if (body.assignedTo !== undefined) {
    if (body.assignedTo === null) {
      update.assignedTo = null;
    } else {
      if (!mongoose.isValidObjectId(body.assignedTo)) {
        return c.json({ error: "Invalid assignedTo id" }, 400);
      }
      const assignee = await User.findById(body.assignedTo).lean();
      if (!assignee || !isSupervisorOrAdmin(assignee)) {
        return c.json({ error: "Tickets can only be assigned to a supervisor or administrator" }, 400);
      }
      update.assignedTo = assignee._id;
    }
  }
  if (body.actionTaken !== undefined) {
    update.actionTaken = typeof body.actionTaken === "string" ? body.actionTaken.trim().slice(0, 2000) || null : null;
  }
  if (body.resolutionNote !== undefined) {
    update.resolutionNote = typeof body.resolutionNote === "string" ? body.resolutionNote.trim().slice(0, 2000) || null : null;
  }

  if (Object.keys(update).length === 0) {
    return c.json({ error: "Nothing to update" }, 400);
  }

  const ticket = await Complaint.findByIdAndUpdate(id, update, { new: true })
    .populate("raisedBy", "name email")
    .populate("guestName")
    .populate("guestEmail")
    .populate("relatedProduct", "name brand imageUrl")
    .populate("assignedTo", "name email")
    .populate("resolvedBy", "name email");
  if (!ticket) return c.json({ error: "Not found" }, 404);
  return c.json({ data: ticket, message: "Ticket updated" });
});

export default app;