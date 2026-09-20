// ═══════════════════════════════════════════════════════
// FILE: src/routes/analytics.ts
// Chart.js-ready analytics.
//  GET /api/analytics/supervisor  supervisors + admins:
//      review workload, new-product counts, my review performance
//  GET /api/analytics/admin       administrators only:
//      users, updates/day, products added, supervisor + user
//      leaderboards, complaint stats
// ═══════════════════════════════════════════════════════

import { Hono } from "hono";
import mongoose from "mongoose";
import { User, Role } from "../models/user";
import { Product } from "../models/products";
import { UpdateRequest, UpdateStatus } from "../models/updateRequest";
import { Complaint, ComplaintStatus } from "../models/complaint";
import { requireAuth, requireRole } from "../middleware/auth";

const app = new Hono();
app.use(requireAuth);

// ── helpers: daily buckets for the last N days (fills gaps with 0) ──

function dayLabels(days: number): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (days - 1));
  for (let i = 0; i < days; i++) {
    out.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

function chart(labels: string[], data: number[], label: string) {
  return { labels, datasets: [{ label, data }] };
}

async function dailyCounts(
  model: mongoose.Model<never>,
  days: number,
  dateField = "createdAt",
  extraMatch: Record<string, unknown> = {}
): Promise<{ labels: string[]; data: number[] }> {
  const labels = dayLabels(days);
  const start = new Date(labels[0] + "T00:00:00.000Z");
  const rows = await model.aggregate([
    { $match: { [dateField]: { $gte: start }, ...extraMatch } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: `$${dateField}` } },
        count: { $sum: 1 },
      },
    },
  ]);
  const map = new Map<string, number>(rows.map((r: { _id: string; count: number }) => [r._id, r.count]));
  return { labels, data: labels.map((l) => map.get(l) ?? 0) };
}

// ═══════════════════════════════════════════════════
// GET /api/analytics/supervisor
// ═══════════════════════════════════════════════════

app.get(
  "/supervisor",
  requireRole(Role.SUPERVISOR, Role.ADMINISTRATOR),
  async (c) => {
    const me = c.get("authUser");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [
      pendingRequests,
      openComplaints,
      newProductsToday,
      newProductsWeek,
      myReviews,
      additions14d,
      byStatus,
    ] = await Promise.all([
      UpdateRequest.countDocuments({ status: UpdateStatus.PENDING }),
      Complaint.countDocuments({ status: ComplaintStatus.OPEN }),
      Product.countDocuments({ createdAt: { $gte: today } }),
      Product.countDocuments({ createdAt: { $gte: weekAgo } }),
      UpdateRequest.aggregate([
        { $match: { reviewedBy: new mongoose.Types.ObjectId(me.id) } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ["$status", UpdateStatus.APPROVED] }, 1, 0] },
            },
            rejected: {
              $sum: { $cond: [{ $eq: ["$status", UpdateStatus.REJECTED] }, 1, 0] },
            },
          },
        },
      ]),
      dailyCounts(Product as never, 14),
      UpdateRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    ]);

    const mine = myReviews[0] || { total: 0, approved: 0, rejected: 0 };
    const statusMap = Object.fromEntries(
      byStatus.map((r: { _id: string; count: number }) => [r._id, r.count])
    );

    // Supervisors (and admins) also get the full dashboard payload so the
    // Supervisor Dashboard "Analytics" tab (which renders the same charts as
    // the admin page) shows real data — it was showing all zeros before.
    const admin = await buildAdminAnalytics();

    return c.json({
      ...admin,
      queue: { pendingRequests, openComplaints },
      newProducts: { today: newProductsToday, last7d: newProductsWeek },
      myPerformance: {
        total: mine.total,
        approved: mine.approved,
        rejected: mine.rejected,
        approvalRate: mine.total ? Math.round((mine.approved / mine.total) * 100) : 0,
      },
      productAdditions14d: chart(additions14d.labels, additions14d.data, "Products added"),
      requestsByStatus: statusMap,
    });
  }
);

// ═══════════════════════════════════════════════════
// GET /api/analytics/admin
// ═══════════════════════════════════════════════════

async function buildAdminAnalytics() {
  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);

  const [
    usersTotal,
    usersByRole,
    activeUsers,
    productsTotal,
    productsMonth,
    pendingRequests,
    openComplaints,
    userGrowth,
    productAdditions,
    reviews,
    requestsByStatus,
    complaintsByStatus,
    complaintsByCategory,
    supervisorBoard,
    topAdders,
    topRequesters,
  ] = await Promise.all([
    User.countDocuments(),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.countDocuments({ isActive: true }),
    Product.countDocuments(),
    Product.countDocuments({ createdAt: { $gte: monthAgo } }),
    UpdateRequest.countDocuments({ status: UpdateStatus.PENDING }),
    Complaint.countDocuments({ status: ComplaintStatus.OPEN }),
    dailyCounts(User as never, 30),
    dailyCounts(Product as never, 30),
    dailyCounts(UpdateRequest as never, 30, "reviewedAt", {
      reviewedAt: { $ne: null },
      status: { $in: [UpdateStatus.APPROVED, UpdateStatus.REJECTED] },
    }).then(async (all) => {
      // split approved vs rejected per day
      const labels = all.labels;
      const start = new Date(labels[0] + "T00:00:00.000Z");
      const rows = await UpdateRequest.aggregate([
        { $match: { reviewedAt: { $gte: start }, status: { $in: ["approved", "rejected"] } } },
        {
          $group: {
            _id: {
              day: { $dateToString: { format: "%Y-%m-%d", date: "$reviewedAt" } },
              status: "$status",
            },
            count: { $sum: 1 },
          },
        },
      ]);
      const a = new Map<string, number>();
      const r = new Map<string, number>();
      for (const row of rows as { _id: { day: string; status: string }; count: number }[]) {
        (row._id.status === "approved" ? a : r).set(row._id.day, row.count);
      }
      return {
        labels,
        datasets: [
          { label: "Approved", data: labels.map((l) => a.get(l) ?? 0) },
          { label: "Rejected", data: labels.map((l) => r.get(l) ?? 0) },
        ],
      };
    }),
    UpdateRequest.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    // Supervisor leaderboard: reviews, approve/reject, avg review turnaround
    UpdateRequest.aggregate([
      { $match: { reviewedBy: { $ne: null } } },
      {
        $group: {
          _id: "$reviewedBy",
          reviews: { $sum: 1 },
          approved: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ["$status", "rejected"] }, 1, 0] } },
          avgTurnaroundMs: { $avg: { $subtract: ["$reviewedAt", "$createdAt"] } },
        },
      },
      { $sort: { reviews: -1 } },
      { $limit: 20 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    ]),
    // Top product contributors
    Product.aggregate([
      { $match: { createdBy: { $ne: null } } },
      { $group: { _id: "$createdBy", productsAdded: { $sum: 1 } } },
      { $sort: { productsAdded: -1 } },
      { $limit: 10 },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    ]),
    // Top update proposers
    UpdateRequest.aggregate([
      { $group: { _id: "$requestedBy", requestsMade: { $sum: 1 } } },
      { $sort: { requestsMade: -1 } },
      { $limit: 10 },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    ]),
  ]);

  const roleMap = Object.fromEntries(
    (usersByRole as { _id: string; count: number }[]).map((r) => [r._id, r.count])
  );

  return {
    totals: {
      users: usersTotal,
      usersByRole: roleMap,
      activeUsers,
      products: productsTotal,
      productsThisMonth: productsMonth,
      pendingRequests,
      openComplaints,
    },
    userGrowth30d: chart(userGrowth.labels, userGrowth.data, "New users"),
    productAdditions30d: chart(productAdditions.labels, productAdditions.data, "Products added"),
    reviewsDaily30d: reviews,
    requestsByStatus: Object.fromEntries(
      (requestsByStatus as { _id: string; count: number }[]).map((r) => [r._id, r.count])
    ),
    complaintsByStatus: Object.fromEntries(
      (complaintsByStatus as { _id: string; count: number }[]).map((r) => [r._id, r.count])
    ),
    complaintsByCategory: Object.fromEntries(
      (complaintsByCategory as { _id: string; count: number }[]).map((r) => [r._id, r.count])
    ),
    supervisorLeaderboard: (
      supervisorBoard as {
        _id: unknown;
        reviews: number;
        approved: number;
        rejected: number;
        avgTurnaroundMs: number | null;
        user?: { name: string; email: string; role: string };
      }[]
    ).map((s) => ({
      name: s.user?.name ?? "Unknown",
      email: s.user?.email ?? "—",
      reviews: s.reviews,
      approved: s.approved,
      rejected: s.rejected,
      approvalRate: s.reviews ? Math.round((s.approved / s.reviews) * 100) : 0,
      avgReviewHours:
        s.avgTurnaroundMs != null ? Math.round((s.avgTurnaroundMs / 3600000) * 10) / 10 : null,
    })),
    topContributors: {
      byProducts: (
        topAdders as { productsAdded: number; user?: { name: string; email: string } }[]
      ).map((u) => ({
        name: u.user?.name ?? "Unknown",
        email: u.user?.email ?? "—",
        productsAdded: u.productsAdded,
      })),
      byRequests: (
        topRequesters as { requestsMade: number; user?: { name: string; email: string } }[]
      ).map((u) => ({
        name: u.user?.name ?? "Unknown",
        email: u.user?.email ?? "—",
        requestsMade: u.requestsMade,
      })),
    },
  };
}

// GET /api/analytics/admin — administrators only
app.get("/admin", requireRole(Role.ADMINISTRATOR), async (c) => {
  return c.json(await buildAdminAnalytics());
});

export default app;
