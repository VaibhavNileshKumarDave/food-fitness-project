// Quick verification of seeded data (run with bun from backend-bridge)
import mongoose from "mongoose";
import { User, Role } from "../models/user";
import { Product, Source } from "../models/products";
import { UpdateRequest } from "../models/updateRequest";
import { Complaint } from "../models/complaint";
import { SupervisorRequest } from "../models/supervisorRequest";

const MONGO = process.env.MONGO_URI || process.env.MONGO_URL!;
await mongoose.connect(MONGO);

const [users, byRole, products, barcodeProds, updates, complaints, supReqs, prodDates, userDates, scanned] = await Promise.all([
  User.countDocuments(),
  User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
  Product.countDocuments(),
  Product.countDocuments({ source: Source.BARCODE }),
  UpdateRequest.countDocuments(),
  Complaint.countDocuments(),
  SupervisorRequest.countDocuments(),
  Product.find({}, { createdAt: 1, name: 1, scores: 1 }).sort({ createdAt: 1 }).limit(10).lean(),
  User.find({}, { createdAt: 1, email: 1 }).sort({ createdAt: 1 }).limit(8).lean(),
  Product.find({ source: Source.BARCODE }, { barcode: 1, name: 1, "scores.overall": 1, createdBy: 1, timesScanned: 1, createdAt: 1 })
    .sort({ createdAt: 1 }).limit(6).lean(),
]);

const roleMap = Object.fromEntries(byRole.map((r) => [r._id, r.count]));
console.log("USERS:", users, JSON.stringify(roleMap));
console.log("PRODUCTS total:", products, "| source=barcode:", barcodeProds);
console.log("UPDATE REQUESTS:", updates, "| COMPLAINTS:", complaints, "| SUPERVISOR REQS:", supReqs);
console.log("\nEarliest vs latest product createdAt:");
for (const p of prodDates as any[]) console.log("  ", p.createdAt.toISOString().slice(0, 10), p.name);
console.log("\nUser createdAt sample:");
for (const u of userDates as any[]) console.log("  ", u.createdAt.toISOString().slice(0, 10), u.email);
console.log("\nScanned products sample (barcode | name | score | timesScanned | createdBy):");
for (const p of scanned as any[]) console.log("  ", p.barcode, "|", p.name, "|", p.scores?.overall, "|", p.timesScanned, "|", p.createdBy ? "user" : "null", "|", p.createdAt.toISOString().slice(0, 10));
await mongoose.disconnect();