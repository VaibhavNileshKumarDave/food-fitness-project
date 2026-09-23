// ═══════════════════════════════════════════════════════════════
// REAL SEED SCRIPT — barcode scans through the live /scan API
// ═══════════════════════════════════════════════════════════════
//  • Reads products.txt (barcode, product_name, category) from the repo root
//  • Sends EVERY unique barcode to the running backend  POST /api/product/scan
//    one-by-one  → real Open Food Facts + ML analysis, NOT random inserts
//  • Backdates stored products (different users / dates / scan counts)
//  • Seeds users, tickets (complaints), update requests & supervisor
//    requests spread over the last 30 days so every analysis graph
//    (user growth, products added, reviews/day, tickets by status &
//    category, leaderboards) has sensible data
//  • Prints + saves a report: how many barcodes OFC stored vs failed
//
// REQUIRES services running:  bun run dev   (bridge :3000, ML :5001, Mongo)
// Run:  bun run seed-real     (from backend-bridge)
// ═══════════════════════════════════════════════════════════════

import mongoose from "mongoose";
import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { User, Role } from "../models/user";
import { Product } from "../models/products";
import { UpdateRequest, UpdateStatus } from "../models/updateRequest";
import { Complaint, ComplaintCategory, ComplaintStatus } from "../models/complaint";
import { SupervisorRequest, SupervisorRequestStatus } from "../models/supervisorRequest";
import { hashPassword } from "../utils/auth";

// ── env / config ─────────────────────────────────────────────
const MONGO = process.env.MONGO_URI || process.env.MONGO_URL;
if (!MONGO) throw new Error("MONGO_URI / MONGO_URL is not set (loaded from backend-bridge/.env)");
const BRIDGE_URL = process.env.BRIDGE_URL || "http://localhost:3000";
const SCAN_DELAY_MS = Number(process.env.SCAN_DELAY_MS || 500); // polite gap between scans
const PRODUCTS_PATH = resolve(import.meta.dir, "../../products.txt");
const REPORT_PATH = resolve(import.meta.dir, "../../seed-scan-report.json");

// ── parse products.txt → [{ barcode, name, category }] (deduped) ──
function parseProductsFile(): Array<{ barcode: string; name: string; category: string }> {
  const text = readFileSync(PRODUCTS_PATH, "utf-8");
  const seen = new Set<string>();
  const out: Array<{ barcode: string; name: string; category: string }> = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || !line.includes(",")) continue;
    const [barcode, name, category] = line.split(",").map((s) => s.trim());
    if (!/^\d{8,14}$/.test(barcode || "")) continue; // skip header rows
    if (seen.has(barcode)) continue;
    seen.add(barcode);
    out.push({ barcode, name: name || "Unknown", category: category || "Uncategorized" });
  }
  return out;
}

// ── helpers ──────────────────────────────────────────────────
function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Date within the last `maxDaysAgo` days (skewed → more recent). */
function dateDaysAgo(maxDaysAgo: number, skewed = false): Date {
  const d = new Date();
  const days = skewed
    ? Math.floor((1 - Math.pow(Math.random(), 1.5)) * maxDaysAgo)
    : Math.floor(Math.random() * maxDaysAgo);
  d.setDate(d.getDate() - days);
  d.setHours(rand(6, 21), rand(0, 59), rand(0, 59), 0);
  return d;
}

function afterDate(base: Date, minHours: number, maxHours: number, cap: Date): Date {
  const d = new Date(base.getTime() + (minHours + Math.random() * (maxHours - minHours)) * 3600_000);
  return d.getTime() > cap.getTime() ? cap : d;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── report buckets ───────────────────────────────────────────
const report = {
  barcodesTotal: 0,
  storedFromOFC: [] as Array<{ barcode: string; name: string; ofcName?: string }>,
  cached: [] as string[],
  notInOFC: [] as string[],
  ofcNoIngredients: [] as string[],
  mlFailed: [] as string[],
  networkErrors: [] as Array<{ barcode: string; detail: string }>,
  otherErrors: [] as Array<{ barcode: string; detail: string }>,
};
const barcodeName = new Map<string, string>();

// ═══════════════════════════════════════════════════════════════
// 0. PING services
// ═══════════════════════════════════════════════════════════════
try {
  const h = await fetch(`${BRIDGE_URL}/api/health`).then((r) => r.json());
  console.log(`✅ Bridge UP (${BRIDGE_URL}/api/health → ${JSON.stringify(h)})\n`);
} catch {
  console.log(`⚠️  Bridge DOWN at ${BRIDGE_URL} — scans will record network errors.\n`);
}

// ═══════════════════════════════════════════════════════════════
// 1. CONNECT DB + CLEAN previous seed data
// ═══════════════════════════════════════════════════════════════
await mongoose.connect(MONGO);
console.log("✅ Connected to MongoDB\n");

const products = parseProductsFile();
for (const p of products) barcodeName.set(p.barcode, p.name);
report.barcodesTotal = products.length;
const barcodes = products.map((p) => p.barcode);

console.log(`📦 Loaded ${products.length} unique barcodes from products.txt\n`);

const SEED_EMAILS = [
  "admin@nutrivision.local", "supervisor@nutrivision.local", "user@nutrivision.local",
  "alice@nutrivision.local", "bob@nutrivision.local", "charlie@nutrivision.local",
  "diana@nutrivision.local", "edward@nutrivision.local", "fiona@nutrivision.local",
  "george@nutrivision.local", "hannah@nutrivision.local", "supervisor1@nutrivision.local",
  "supervisor2@nutrivision.local", "supervisor3@nutrivision.local",
  ...Array.from({ length: 22 }, (_, i) => `seeduser${i + 1}@nutrivision.local`),
];

console.log("🧹 Cleaning previous seed data...");
await User.deleteMany({ email: { $in: SEED_EMAILS } });
await Product.deleteMany({ barcode: { $in: barcodes } }); // only the seed's own products
await UpdateRequest.deleteMany({});
await Complaint.deleteMany({});
await SupervisorRequest.deleteMany({});
console.log("   Cleaned!\n");

// ═══════════════════════════════════════════════════════════════
// 2. USERS — createdAt spread over last 30 days (user-growth graph)
// ═══════════════════════════════════════════════════════════════
console.log("👥 Seeding users (spread over 30 days)...");

const allUsers: any[] = [];

const admin = await User.create({
  name: "Administrator",
  email: "admin@nutrivision.local",
  passwordHash: await hashPassword("Admin@123"),
  role: Role.ADMINISTRATOR,
  isActive: true,
});
allUsers.push(admin);

const supervisorNames = [
  { name: "Raveena Shah", email: "supervisor@nutrivision.local", password: "Supervisor@123" },
  { name: "Amit Verma", email: "supervisor1@nutrivision.local", password: "Sup@1234" },
  { name: "Priya Nair", email: "supervisor2@nutrivision.local", password: "Sup@1235" },
  { name: "Kabir Mehta", email: "supervisor3@nutrivision.local", password: "Sup@1236" },
];
const supervisors: any[] = [];
for (const s of supervisorNames) {
  const u = await User.create({
    name: s.name, email: s.email, passwordHash: await hashPassword(s.password),
    role: Role.SUPERVISOR, isActive: true, createdAt: dateDaysAgo(30, true),
  });
  supervisors.push(u);
  allUsers.push(u);
}

const regularUserNames = [
  "Arjun Patel", "Sneha Iyer", "Rohan Desai", "Ananya Gupta", "Vikram Singh",
  "Meera Rao", "Aditya Joshi", "Kavya Menon", "Nikhil Kumar", "Ishita Bansal",
  "Rahul Sharma", "Pooja Reddy", "Sandeep Kulkarni", "Tanvi Choudhary", "Manoj Pillai",
  "Divya Saxena", "Gaurav Mishra", "Ritika Kapoor", "Harsha Vardhan", "Neha Agarwal",
  "Siddharth Jain", "Anjali Bhatt",
];
const regularUsers: any[] = [];
let ui = 0;
for (const name of regularUserNames) {
  ui += 1;
  const u = await User.create({
    name,
    email: `seeduser${ui}@nutrivision.local`,
    passwordHash: await hashPassword(`Seeduser${ui}!234`),
    role: Role.USER,
    isActive: ui % 11 !== 0, // a couple deactivated, like real life
    createdAt: dateDaysAgo(30, true),
  });
  regularUsers.push(u);
  allUsers.push(u);
}

console.log(`   Created ${allUsers.length} users (1 admin, ${supervisors.length} supervisors, ${regularUsers.length} users)\n`);

// ═══════════════════════════════════════════════════════════════
// 3. SCAN every barcode → POST /api/product/scan  (ONE BY ONE)
// ═══════════════════════════════════════════════════════════════
console.log("🔍 Scanning barcodes through the live /scan endpoint...\n");

async function scanOne(barcode: string) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 60000);
  try {
    const res = await fetch(`${BRIDGE_URL}/api/product/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    const body: any = await res.json().catch(() => ({}));
    if (res.status === 200 && body.message === "Analyzed and saved") {
      return { code: "stored", product: body.data as any };
    }
    if (res.status === 200) return { code: "cached", detail: body.message };
    if (res.status === 404) return { code: "not_in_ofc", detail: body.error };
    if (res.status === 400) return { code: "no_ingredients", detail: body.error };
    if (res.status === 502) return { code: "ml_failed", detail: body.error };
    return { code: "other", detail: `${res.status}: ${JSON.stringify(body).slice(0, 120)}` };
  } catch (e: any) {
    clearTimeout(t);
    return { code: "network", detail: String(e?.message || e).slice(0, 200) };
  }
}

const scannedProducts: any[] = [];
let progress = 0;

for (const b of products) {
  progress += 1;
  const result = await scanOne(b.barcode);

  if (result.code === "stored") {
    report.storedFromOFC.push({ barcode: b.barcode, name: b.name, ofcName: result.product?.name });
    scannedProducts.push(result.product);
    console.log(`   ✓ [${progress}/${products.length}] ${b.barcode} ${b.name} → STORED (OFC: ${result.product?.name})`);
  } else if (result.code === "cached") {
    report.cached.push(b.barcode);
    console.log(`   ◐ [${progress}/${products.length}] ${b.barcode} ${b.name} → already in cache`);
  } else {
    let bucket: string[] | Array<{ barcode: string; detail: string }>;
    if (result.code === "not_in_ofc") { report.notInOFC.push(b.barcode); bucket = report.notInOFC; }
    else if (result.code === "no_ingredients") { report.ofcNoIngredients.push(b.barcode); bucket = report.ofcNoIngredients; }
    else if (result.code === "ml_failed") { report.mlFailed.push(b.barcode); bucket = report.mlFailed; }
    else if (result.code === "network") { report.networkErrors.push({ barcode: b.barcode, detail: String(result.detail) }); bucket = report.networkErrors; }
    else { report.otherErrors.push({ barcode: b.barcode, detail: String(result.detail) }); bucket = report.otherErrors; }
    const why =
      result.code === "not_in_ofc" ? "not in OFC" :
      result.code === "no_ingredients" ? "OFC: no ingredients" :
      result.code === "ml_failed" ? "ML failed" :
      result.code === "network" ? "network" : "other";
    if (bucket.length <= 5 || true) {
      console.log(`   ✗ [${progress}/${products.length}] ${b.barcode} ${b.name} → ${why}`);
    }
  }

  // polite delay between requests
  await new Promise((r) => setTimeout(r, SCAN_DELAY_MS + Math.floor(Math.random() * 300)));
}

console.log(`\n✅ Scanning done — ${scannedProducts.length} stored from OFC, ${products.length - scannedProducts.length} did not save\n`);

// ═══════════════════════════════════════════════════════════════
// 4. BACKDATE stored products → different users / dates / scan counts
// ═══════════════════════════════════════════════════════════════
if (scannedProducts.length > 0) {
  console.log("📅 Backdating stored products (users + dates + scan counts)...");

  // weighted contributor pool so the "top contributors" chart varies
  const contributorPool: any[] = [
    ...regularUsers, ...regularUsers, ...regularUsers,
    ...supervisors, ...supervisors, admin,
  ];

  for (const p of scannedProducts) {
    const created = dateDaysAgo(30, false); // uniform spread across the 30 days
    const lastScanned = afterDate(created, 0, 72, new Date());
    // NOTE: use the RAW driver — Mongoose strips a manually-set createdAt from
    // updateOne/save (the timestamps plugin owns that field), so the regular
    // product.updateOne() / save() will NOT move createdAt. Bypass casting
    // with Product.collection.updateOne and cast _id ourselves.
    let oid: any = p._id;
    if (typeof p._id === "string" && mongoose.Types.ObjectId.isValid(p._id)) {
      oid = new mongoose.Types.ObjectId(p._id);
    }
    await Product.collection.updateOne(
      { _id: oid },
      {
        $set: {
          createdBy: pick(contributorPool)._id,
          updatedBy: null,
          createdAt: created,
          updatedAt: lastScanned,
          timesScanned: rand(1, 70),
          lastScannedAt: lastScanned,
        },
      }
    );
  }
  console.log(`   Backdated ${scannedProducts.length} product(s)\n`);
}

// ═══════════════════════════════════════════════════════════════
// 5. UPDATE REQUESTS — reviews/day + status doughnut + leaderboards
// ═══════════════════════════════════════════════════════════════
const productPool = scannedProducts.length > 0
  ? await Product.find({ barcode: { $in: report.storedFromOFC.map((s) => s.barcode) } }).limit(30)
  : await Product.find().limit(30);

let totalUpdateRequests = 0;

if (productPool.length > 0) {
  console.log("📝 Seeding update requests (30-day spread)...");

  const reasons = [
    "Updated brand name after manufacturer's rebranding.",
    "Corrected nutritional values based on new packaging.",
    "Added missing allergen information.",
    "Ingredient list changed on latest packaging.",
    "Product discontinued — request to archive.",
    "Fixed wrong category classification.",
    "Scanned product returned incorrect name, corrected now.",
  ];
  const reviewNotes: Record<string, string> = {
    approved: ["Verified with supplier — approved.", "Looks correct, merging changes.", "Packaging confirms the edit."],
    rejected: ["Insufficient evidence — rejected.", "Conflicts with official data.", "Please provide photo proof of new label."],
  };

  const requests: any[] = [];
  const usedPairs = new Set<string>();
  // never exceed the number of unique (product × user) pairings — otherwise the
  // loop can spin forever when the product pool is tiny (e.g. 1 stored product)
  const pairBudget = productPool.length * (regularUsers.length || allUsers.length);
  const totalReq = Math.min(26, pairBudget);
  let ri = 0;
  const maxAttempts = totalReq * 40 + 10;
  while (requests.length < totalReq && ri < maxAttempts) {
    ri += 1;
    const product = productPool[ri % productPool.length];
    const proposer = pick(regularUsers.length ? regularUsers : allUsers);
    if (usedPairs.has(`${product._id}|${proposer._id}`)) continue;
    usedPairs.add(`${product._id}|${proposer._id}`);

    // first ~40% pending, rest split approved/rejected
    const status = requests.length < Math.floor(totalReq * 0.4)
      ? UpdateStatus.PENDING
      : Math.random() < 0.55 ? UpdateStatus.APPROVED : UpdateStatus.REJECTED;

    const createdAt = dateDaysAgo(30);
    const doc: any = {
      product: product._id,
      requestedBy: proposer._id,
      changes: { name: String(product.name).slice(0, 200) },
      reason: pick(reasons),
      status,
      createdAt,
      updatedAt: new Date(),
    };

    if (status !== UpdateStatus.PENDING) {
      doc.reviewedBy = pick(supervisors)._id; // leaderboard spread
      doc.reviewedAt = afterDate(createdAt, 1, 72, new Date());
      doc.reviewNote = pick(reviewNotes[status]);
    }
    requests.push(doc);
  }

  await UpdateRequest.insertMany(requests);
  console.log(`   Created ${requests.length} update requests (${requests.filter((r) => r.status === UpdateStatus.PENDING).length} pending, ${requests.filter((r) => r.status !== UpdateStatus.PENDING).length} reviewed)\n`);
  totalUpdateRequests = requests.length;
} else {
  console.log("⚠️  No products in DB — skipping update requests.\n");
}

// ═══════════════════════════════════════════════════════════════
// 6. COMPLAINTS / TICKETS — status + category charts
// ═══════════════════════════════════════════════════════════════
console.log("🎫 Seeding complaints (tickets)...");

const categories = Object.values(ComplaintCategory);
const subjects = [
  "Wrong nutritional info vs packaging", "Barcode returns wrong product",
  "Please remove discontinued product", "Incorrect ingredient classification",
  "Scan page bug on mobile", "Add multi-language support",
  "Outdated product data", "Health score looks wrong",
  "Supervisor never responded to my proposal", "Delete request for harmful product",
  "Duplicate product entry found", "Missing allergen label",
  "Product image is wrong", "Search returning irrelevant results",
  "Add more detailed analysis", "Incorrect brand shown",
];
const descriptions = [
  "The nutritional information shown does not match the printed label on the package.",
  "Scanning this barcode opens a completely different product.",
  "This product has been discontinued in stores for months.",
  "The health score does not match the ingredient list on the box.",
  "Barcode camera scanning fails on low-light devices.",
  "It would help to have the analysis available in Hindi and Gujarati.",
  "The stored data is from an older version of the product.",
  "The score seems too harsh for this product.",
  "I submitted a proposal two weeks ago and got no response.",
  "This product contains many artificial additives and should be flagged.",
  "There are two entries for the same product with different scores.",
  "Allergen information is missing for this item.",
  "The label photo shown belongs to a different variant.",
  "Typing a partial name returns products from unrelated categories.",
  "The matched-ingredient reasons are too generic.",
  "The brand name is displayed incorrectly.",
];

const tickets: any[] = [];
for (let i = 0; i < 30; i++) {
  const category = pick(categories);
  const statusRoll = Math.random();
  const status =
    statusRoll < 0.35 ? ComplaintStatus.OPEN :
    statusRoll < 0.55 ? ComplaintStatus.IN_REVIEW :
    statusRoll < 0.9 ? ComplaintStatus.RESOLVED : ComplaintStatus.DISMISSED;

  const createdAt = dateDaysAgo(30);
  const isGuest = i % 3 === 0;
  const subject = pick(subjects);

  const ticket: any = {
    subject: subject.slice(0, 100),
    description: pick(descriptions),
    category,
    relatedProduct: productPool.length > 0 && i % 4 !== 3 ? productPool[i % productPool.length]._id : null,
    relatedIngredient: i % 5 === 0 ? pick(["sugar", "palm oil", "salt", "artificial color"]) : null,
    relatedRequest: null,
    raisedBy: isGuest ? null : pick(regularUsers.length ? regularUsers : allUsers)._id,
    guestName: isGuest ? pick(["Ramesh K.", "Farah A.", "Dev P.", "Lakshmi S."]) : null,
    guestEmail: isGuest ? `guest${i}@example.com` : null,
    status,
    createdAt,
    updatedAt: new Date(),
  };

  if (status === ComplaintStatus.IN_REVIEW || status === ComplaintStatus.RESOLVED) {
    ticket.assignedTo = Math.random() < 0.5 ? admin._id : pick(supervisors)._id;
  }
  if (status === ComplaintStatus.RESOLVED) {
    ticket.actionTaken = pick(["Product data updated and verified.", "Duplicate entry merged.", "Ingredient classification fixed.", "Documented as known issue."]);
    ticket.resolutionNote = "Thank you for reporting — we have taken care of it.";
    ticket.resolvedBy = Math.random() < 0.5 ? admin._id : pick(supervisors)._id;
    ticket.resolvedAt = afterDate(createdAt, 1, 96, new Date());
  }
  tickets.push(ticket);
}

await Complaint.insertMany(tickets);
console.log(`   Created ${tickets.length} complaints (${tickets.filter((t) => t.raisedBy === null).length} guest)\n`);

// ═══════════════════════════════════════════════════════════════
// 7. SUPERVISOR REQUESTS
// ═══════════════════════════════════════════════════════════════
console.log("📋 Seeding supervisor requests...");

const apps = [
  { name: "Meghna Iyer", email: "app1@example.com", org: "Local Health NGO", exp: "6 years food safety & quality control", msg: "I have 6 years of experience in food safety and would love to help review products." },
  { name: "Rajat Bose", email: "app2@example.com", org: "University Nutrition Dept", exp: "4 years nutrition research", msg: "Nutrition researcher looking to contribute to community product review." },
  { name: "Sana Khan", email: "app3@example.com", org: "Community Clinic", exp: "3 years public health work", msg: "Community health worker interested in reviewing food products for local markets." },
  { name: "Devang Shah", email: "app4@example.com", org: "Fitness Studio", exp: "5 years dietitian practice", msg: "Practicing dietitian seeking to volunteer as a product reviewer." },
  { name: "Naina Reddy", email: "app5@example.com", org: "Food Tech Startup", exp: "2 years QA specialist", msg: "Former quality assurance specialist in the food industry." },
  { name: "Kunal Suri", email: "app6@example.com", org: "School Nutrition Program", exp: "3 years school meals oversight", msg: "Interested in helping keep school food products safe and accurate." },
];

const supRequests: any[] = [];
for (let i = 0; i < apps.length; i++) {
  const a = apps[i];
  const createdAt = dateDaysAgo(30);
  const status = i < 2 ? SupervisorRequestStatus.PENDING : i < 4 ? SupervisorRequestStatus.APPROVED : SupervisorRequestStatus.REJECTED;
  supRequests.push({
    name: a.name, email: a.email, passwordHash: await hashPassword("Applicant@123"),
    organization: a.org, experience: a.exp, message: a.msg, status, createdAt, updatedAt: new Date(),
    reviewedBy: status === SupervisorRequestStatus.PENDING ? null : admin._id,
    reviewedAt: status === SupervisorRequestStatus.PENDING ? null : afterDate(createdAt, 1, 120, new Date()),
    reviewNote:
      status === SupervisorRequestStatus.PENDING ? null :
      status === SupervisorRequestStatus.APPROVED ? "Welcome aboard! Please review the supervisor guidelines." :
      "Insufficient experience for this role. Please reapply after gaining more experience.",
  });
}
await SupervisorRequest.insertMany(supRequests);
console.log(`   Created ${supRequests.length} supervisor requests\n`);

// ═══════════════════════════════════════════════════════════════
// 8. REPORT — OFC stored vs failed barcodes
// ═══════════════════════════════════════════════════════════════
const totStored = report.storedFromOFC.length;
const totFailed = products.length - totStored;
const failedBreakdown = {
  notInOFC: report.notInOFC.length,
  ofcNoIngredients: report.ofcNoIngredients.length,
  mlFailed: report.mlFailed.length,
  networkErrors: report.networkErrors.length,
  otherErrors: report.otherErrors.length,
};

const reportData = {
  generatedAt: new Date().toISOString(),
  summary: {
    barcodesTotal: report.barcodesTotal,
    storedFromOFC: totStored,
    failedTotal: totFailed,
    ...failedBreakdown,
  },
  storedProducts: report.storedFromOFC,
  failed: {
    notInOFC: report.notInOFC,
    ofcNoIngredients: report.ofcNoIngredients,
    mlFailed: report.mlFailed,
    networkErrors: report.networkErrors,
    otherErrors: report.otherErrors,
  },
  seeded: {
    users: allUsers.length,
    productsScannedBackdated: scannedProducts.length,
    updateRequests: totalUpdateRequests,
    complaints: tickets.length,
    supervisorRequests: supRequests.length,
  },
};
writeFileSync(REPORT_PATH, JSON.stringify(reportData, null, 2) + "\n");

// ── console summary ──
console.log("\n" + "═".repeat(64));
console.log("            SEED-SCAN REPORT");
console.log("═".repeat(64));
console.log(`Total barcodes attempted        : ${report.barcodesTotal}`);
console.log(`✅ Stored to DB from OFC        : ${totStored}`);
console.log(`❌ Failed                       : ${totFailed}`);
console.log("─".repeat(64));
console.log(`   not found in OFC             : ${report.notInOFC.length}`);
console.log(`   found, no ingredient data    : ${report.ofcNoIngredients.length}`);
console.log(`   ML analysis failed           : ${report.mlFailed.length}`);
console.log(`   network / other errors       : ${report.networkErrors.length + report.otherErrors.length}`);
console.log("─".repeat(64));
if (report.storedFromOFC.length > 0) {
  console.log("Stored products:");
  for (const s of report.storedFromOFC) {
    console.log(`   • ${s.barcode}  ${s.name}${s.ofcName ? `  →  (OFC: ${s.ofcName})` : ""}`);
  }
} else {
  console.log("No products were stored from OFC.");
}
console.log("═".repeat(64));
console.log("Seeded data (for analysis graphs):");
console.log(`   Users               : ${allUsers.length}  (createdAt spread over 30d)`);
console.log(`   Products (scanned)  : ${scannedProducts.length}  (backdated + assigned to users)`);
console.log(`   Update requests     : ${totalUpdateRequests}  (createdAt + reviewedAt over 30d)`);
console.log(`   Complaints/tickets  : ${tickets.length}  (30d spread, statuses + categories)`);
console.log(`   Supervisor requests : ${supRequests.length}`);
console.log("═".repeat(64));
console.log(`Full report saved → ${REPORT_PATH}`);
console.log("");
console.log("Demo logins:");
console.log("   Admin       admin@nutrivision.local / Admin@123");
console.log("   Supervisor  supervisor@nutrivision.local / Supervisor@123");
console.log(`   User        seeduser1@nutrivision.local / Seeduser1!234`);
console.log("═".repeat(64));

await mongoose.disconnect();
process.exit(0);