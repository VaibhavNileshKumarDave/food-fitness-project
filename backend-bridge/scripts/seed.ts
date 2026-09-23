// ═══════════════════════════════════════════════════════
// Comprehensive Seed Script (with CSV import)
// Adds users, supervisors, products (from CSV + seed), tickets,
// update requests, supervisor requests, and ingredient data.
// Run: bun run seed
// ═══════════════════════════════════════════════════════

import mongoose from "mongoose";
import { readFileSync, writeFileSync } from "fs";
import { resolve } from "path";
import { User, Role } from "../models/user";
import { Product, Source, IngredientCategory, VerdictLabel, VerdictColor, VerdictEmoji } from "../models/products";
import { UpdateRequest, UpdateStatus } from "../models/updateRequest";
import { Complaint, ComplaintCategory, ComplaintStatus } from "../models/complaint";
import { SupervisorRequest, SupervisorRequestStatus } from "../models/supervisorRequest";
import { hashPassword } from "../utils/auth";

const MONGO = process.env.MONGO_URI || process.env.MONGO_URL;
if (!MONGO) throw new Error("MONGO_URI / MONGO_URL is not set");

// ═══════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════

function getVerdictFromScore(score: number) {
  if (score >= 75) return { label: VerdictLabel.EXCELLENT, color: VerdictColor.EXCELLENT, emoji: VerdictEmoji.EXCELLENT, message: "This product has mostly real, natural ingredients!" };
  if (score >= 55) return { label: VerdictLabel.GOOD, color: VerdictColor.GOOD, emoji: VerdictEmoji.GOOD, message: "Decent product with some minor concerns." };
  if (score >= 40) return { label: VerdictLabel.MODERATE, color: VerdictColor.MODERATE, emoji: VerdictEmoji.MODERATE, message: "Mixed ingredients — consume in moderation." };
  if (score >= 25) return { label: VerdictLabel.CAUTION, color: VerdictColor.CAUTION, emoji: VerdictEmoji.CAUTION, message: "Contains harmful additives. Limit consumption." };
  return { label: VerdictLabel.AVOID, color: VerdictColor.AVOID, emoji: VerdictEmoji.AVOID, message: "Highly processed with harmful ingredients. Best avoided!" };
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let inQuotes = false;
  let currentField = "";

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (text[i + 1] === '"') { currentField += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (char === ',' && !inQuotes) {
      current.push(currentField.trim());
      currentField = "";
    } else if (char === '\n' && !inQuotes) {
      current.push(currentField.trim());
      rows.push(current);
      current = [];
      currentField = "";
    } else if (char === '\r' && !inQuotes) {
      // skip
    } else {
      currentField += char;
    }
  }
  if (currentField.trim() || current.length > 0) {
    current.push(currentField.trim());
    rows.push(current);
  }
  return rows;
}

function randomDate(daysBack: number, now: Date) {
  const d = new Date(now);
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  return d;
}

// ── Load ingredients DB for scoring ──
const ingredientsDbPath = resolve(import.meta.dir, "../../backend-ml/data/ingredients_db.json");

// ═══════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════

await mongoose.connect(MONGO);
console.log("✅ Connected to MongoDB\n");

// Clear everything
console.log("🧹 Clearing existing data...");
await User.deleteMany({ email: { $in: [
  "admin@nutrivision.local", "supervisor@nutrivision.local", "user@nutrivision.local",
  "alice@nutrivision.local", "bob@nutrivision.local", "charlie@nutrivision.local",
  "diana@nutrivision.local", "edward@nutrivision.local", "fiona@nutrivision.local",
  "george@nutrivision.local", "hannah@nutrivision.local", "supervisor1@nutrivision.local",
  "supervisor2@nutrivision.local", "supervisor3@nutrivision.local",
] } });
await Product.deleteMany({});
await UpdateRequest.deleteMany({});
await Complaint.deleteMany({});
await SupervisorRequest.deleteMany({});
console.log("   Cleared!\n");

// ═══════════════════════════════════════════════════════
// 1. USERS
// ═══════════════════════════════════════════════════════
console.log("👥 Seeding users...");

const users: any[] = [];

const admin = await User.create({
  name: "Administrator",
  email: "admin@nutrivision.local",
  passwordHash: await hashPassword("Admin@123"),
  role: Role.ADMINISTRATOR,
  isActive: true,
});
users.push(admin);

const supervisor = await User.create({
  name: "Supervisor One",
  email: "supervisor@nutrivision.local",
  passwordHash: await hashPassword("Supervisor@123"),
  role: Role.SUPERVISOR,
  isActive: true,
});
users.push(supervisor);

const user1 = await User.create({
  name: "Demo User",
  email: "user@nutrivision.local",
  passwordHash: await hashPassword("User@123"),
  role: Role.USER,
  isActive: true,
});
users.push(user1);

const additionalUsers = [
  { name: "Alice Johnson", email: "alice@nutrivision.local", password: "Alice@123" },
  { name: "Bob Smith", email: "bob@nutrivision.local", password: "Bob@12345" },
  { name: "Charlie Brown", email: "charlie@nutrivision.local", password: "Charlie@123" },
  { name: "Diana Prince", email: "diana@nutrivision.local", password: "Diana@123" },
  { name: "Edward Norton", email: "edward@nutrivision.local", password: "Edward@123" },
  { name: "Fiona Apple", email: "fiona@nutrivision.local", password: "Fiona@123" },
  { name: "George Costanza", email: "george@nutrivision.local", password: "George@123" },
  { name: "Hannah Abbott", email: "hannah@nutrivision.local", password: "Hannah@123" },
];

for (const u of additionalUsers) {
  const created = await User.create({
    name: u.name, email: u.email, passwordHash: await hashPassword(u.password),
    role: Role.USER, isActive: true,
    createdAt: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000),
  });
  users.push(created);
}

const additionalSupervisors = [
  { name: "Super Sally", email: "supervisor1@nutrivision.local", password: "Sup@1234" },
  { name: "Super Sam", email: "supervisor2@nutrivision.local", password: "Sup@1235" },
  { name: "Super Sarah", email: "supervisor3@nutrivision.local", password: "Sup@1236" },
];

for (const s of additionalSupervisors) {
  const created = await User.create({
    name: s.name, email: s.email, passwordHash: await hashPassword(s.password),
    role: Role.SUPERVISOR, isActive: true,
    createdAt: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000),
  });
  users.push(created);
}

console.log(`   Created ${users.length} users (1 admin, 4 supervisors, ${users.length - 5} regular users)\n`);

// ═══════════════════════════════════════════════════════
// 2. PRODUCTS - from CSV files
// ═══════════════════════════════════════════════════════
console.log("📦 Seeding products from CSV files...");

const now = new Date();
const productCreators = [admin._id, supervisor._id, user1._id, ...users.slice(3, 8).map(u => u._id)];

// Load ingredients DB for classification
const ingredientFile = readFileSync(ingredientsDbPath, "utf-8");
const ING_DB: Record<string, any> = JSON.parse(ingredientFile);

function classifyIngredient(name: string): { category: string; reason: string } | null {
  const clean = name.toLowerCase().trim();
  if (ING_DB[clean]) return { category: ING_DB[clean].category, reason: ING_DB[clean].reason };
  for (const key of Object.keys(ING_DB)) {
    if (clean.includes(key) || key.includes(clean)) return { category: ING_DB[key].category, reason: ING_DB[key].reason };
  }
  const harmful = ["sugar", "sweetener", "syrup", "high fructose", "corn syrup", "palm oil", "ghee", "butter", "trans fat", "hydrogenated", "sodium nitrate", "artificial color", "artificial flavor", "caramel"];
  const warning = ["salt", "sodium chloride", "caffeine", "alcohol", "artificial sweetener", "preservative", "emulsifier"];
  const good = ["whole grain", "oat", "protein", "fiber", "fruit", "vegetable", "nut", "seed", "milk", "yogurt", "honey", "quinoa", "soybean", "almond", "brown", "organic"];

  for (const kw of harmful) if (clean.includes(kw)) return { category: "harmful", reason: `${name} — harmful additive` };
  for (const kw of warning) if (clean.includes(kw)) return { category: "warning", reason: `${name} — consume in moderation` };
  for (const kw of good) if (clean.includes(kw)) return { category: "good", reason: `${name} — beneficial ingredient` };
  return null;
}

function parseIngredients(ingStr: string): Array<{ name: string; value: number | null; unit: string | null }> {
  if (!ingStr || ingStr === "NULL" || typeof ingStr !== "string") return [];
  const parts = ingStr.split(",").map(p => p.trim()).filter(p => p.length > 0);

  return parts.map((part, i) => {
    const qtyMatch = part.match(/(\d+(?:\.\d+)?)\s*(g|mg|%|kg|ml|pcs|tablet|capsule)/i);
    const value = qtyMatch ? parseFloat(qtyMatch[1]) : null;
    const unit = qtyMatch ? qtyMatch[2].toLowerCase() : null;
    const cleanName = part
      .replace(/(\d+(?:\.\d+)?)\s*(g|mg|%|kg|ml|pcs|tablet|capsule)/gi, "")
      .replace(/INS\s*\d+/gi, "")
      .replace(/E\d+/gi, "")
      .replace(/^\(|\)$/g, "")
      .trim()
      .split("(")[0]
      .trim();
    return { name: cleanName.toLowerCase(), value, unit };
  }).filter(si => si.name.length > 0);
}

function scoreProduct(ingredients: string[], nutriments: any): { overall: number; matched: any[]; unknown: string[] } {
  let score = 50;
  const matched: any[] = [];
  const unknown: string[] = [];

  for (const ing of ingredients) {
    const clean = ing.replace(/[\d.]+%?/g, "").trim().replace(/\s*\(.*\)\s*/g, "").trim().toLowerCase();
    if (!clean || clean.length < 2) continue;
    const classification = classifyIngredient(clean);
    if (classification) {
      matched.push({ ingredient: clean, category: classification.category, reason: classification.reason });
    } else {
      unknown.push(clean);
    }
  }

  for (const m of matched) {
    if (m.category === "good") score += 5;
    if (m.category === "neutral") score -= 2;
    if (m.category === "harmful") score -= 12;
    if (m.category === "warning") score -= 5;
  }

  if (nutriments) {
    if (nutriments.sugars_g !== undefined && nutriments.sugars_g > 10) score -= 5;
    if (nutriments.saturated_fat_g !== undefined && nutriments.saturated_fat_g > 5) score -= 3;
    if (nutriments.sodium_mg !== undefined && nutriments.sodium_mg > 300) score -= 3;
    if (nutriments.proteins_100g !== undefined && nutriments.proteins_100g > 5) score += 3;
    if (nutriments.fiber_100g !== undefined && nutriments.fiber_100g > 3) score += 3;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  return { overall: score, matched, unknown };
}

function generateBarcode(category: string, index: number): string {
  const prefixes: Record<string, string> = {
    "BISCUIT": "89010580", "NOODLES": "89010580", "BEVERAGES": "89010580",
    "SNACKS": "89060320", "DAIRY": "01234567", "BAKERY": "01111111",
    "SWEETENERS": "09876543", "OILS": "89010580", "SPIRITS": "89010580",
    "CONFACTIONERY": "01234567", "COOKING": "89010580", "CANNED": "89010580",
    "READY": "89010580", "BABY": "89010580", "PERSONAL": "89010580",
    "HEALTH": "89010580", "FROZEN": "89010580", "SAUCE": "89010580",
    "SPIRIT": "89010580", "SPICE": "89010580", "HONEY": "09876543",
    "SPREAD": "07350000", "MIXER": "01234567", "INSTANT": "89010580",
    "BREAKFAST": "03000000", "CONFECTIONERY": "01234567", "ICE": "89010580",
    "PIZZA": "01234567", "PASTA": "89060320", "RICE": "89010580",
  };
  const prefix = prefixes[category.toUpperCase()] || "89010580";
  return `${prefix}${String(index).padStart(6, "0")}`;
}

function getNutriScore(score: number): string {
  if (score >= 80) return "a";
  if (score >= 60) return "b";
  if (score >= 45) return "c";
  if (score >= 30) return "d";
  return "e";
}

const products: any[] = [];
let csvProductCount = 0;

// Process CSV file (primary source only - both files have same data)
const csvFiles = [
  resolve(import.meta.dir, "../../packaged_foods_india-Ieivcg.csv"),
];

// Track seen products to avoid duplicates
const seenProducts = new Set();

for (const csvPath of csvFiles) {
  try {
    const csvText = readFileSync(csvPath, "utf-8");
    const rows = parseCSV(csvText);
    if (rows.length < 2) continue;

    const headers = rows[0];
    const colIdx: Record<string, number> = {};
    headers.forEach((h, i) => { colIdx[h.trim().toLowerCase().replace(/\s+/g, "_")] = i; });

    const nameCol = colIdx["item_name"] ?? 1;
    const brandCol = colIdx["brand_name"] ?? 2;
    const categoryCol = colIdx["category"] ?? 3;
    const ingredientsCol = colIdx["ingredients"] ?? 5;
    const servingCol = colIdx["serving_size_g"] ?? 6;
    const caloriesCol = colIdx["calories_kcal"] ?? 7;
    const carbsCol = colIdx["carbohydrates_g"] ?? 8;
    const proteinCol = colIdx["proteins_g"] ?? 9;
    const fatCol = colIdx["total_fat_g"] ?? 10;
    const satFatCol = colIdx["saturated_fat_g"] ?? 11;
    const sugarCol = colIdx["sugar_g"] ?? 13;
    const sodiumCol = colIdx["sodium_mg"] ?? 14;
    const fiberCol = colIdx["dietary_fiber_g"] ?? 15;
    const cholesterolCol = colIdx["cholesterol_mg"] ?? 16;
    const calciumCol = colIdx["calcium_mg"] ?? 18;
    const ironCol = colIdx["iron_mg"] ?? 20;

    const dataRows = rows.slice(1);
    console.log(`   Processing ${csvPath} (${dataRows.length} rows)...`);

    // Limit to 50 products per CSV for demo
    const limit = 50;
    const limitedRows = dataRows.slice(0, limit);

    for (const row of limitedRows) {
      if (row.length < 20) continue;

      const name = row[nameCol]?.trim();
      const brand = row[brandCol]?.trim() || null;
      const category = row[categoryCol]?.trim() || "Uncategorized";

      if (!name || name === "NULL" || name.length < 2) continue;

      // Skip duplicates (brand + name)
      const prodKey = `${brand}|${name}`;
      if (seenProducts.has(prodKey)) continue;
      seenProducts.add(prodKey);

      csvProductCount++;
      const barcode = generateBarcode(category, csvProductCount);
      const ingredientsStr = row[ingredientsCol] || "";
      const parsedIngredients = parseIngredients(ingredientsStr).slice(0, 15);
      const structuredIngredients = parsedIngredients.map((si, i) => ({ ...si, position: si.position ?? i }));

      const nutriments: any = {};
      if (row[caloriesCol]) nutriments.energy_kcal_100g = parseFloat(row[caloriesCol]);
      if (row[carbsCol]) nutriments.carbohydrates_100g = parseFloat(row[carbsCol]);
      if (row[proteinCol]) nutriments.proteins_100g = parseFloat(row[proteinCol]);
      if (row[fatCol]) nutriments.fat_100g = parseFloat(row[fatCol]);
      if (row[satFatCol]) nutriments.saturated_fat_100g = parseFloat(row[satFatCol]);
      if (row[sugarCol]) nutriments.sugars_100g = parseFloat(row[sugarCol]);
      if (row[sodiumCol]) nutriments.sodium_100g = parseFloat(row[sodiumCol]) / 1000;
      if (row[fiberCol]) nutriments.fiber_100g = parseFloat(row[fiberCol]);
      if (row[cholesterolCol]) nutriments.cholesterol_100g = parseFloat(row[cholesterolCol]);
      if (row[calciumCol]) nutriments.calcium_mg = parseFloat(row[calciumCol]);
      if (row[ironCol]) nutriments.iron_mg = parseFloat(row[ironCol]);

      const ingredientNames = structuredIngredients.map(si => si.name);
      const scored = scoreProduct(ingredientNames, nutriments);
      const overallScore = scored.overall;
      const nutriscoreGrade = getNutriScore(overallScore);

      // Determine allergens
      const allergens: string[] = [];
      if (ingredientsStr.toLowerCase().includes("milk") || ingredientsStr.toLowerCase().includes("dairy")) allergens.push("milk");
      if (ingredientsStr.toLowerCase().includes("gluten") || ingredientsStr.toLowerCase().includes("wheat") || ingredientsStr.toLowerCase().includes("flour")) allergens.push("gluten");
      if (ingredientsStr.toLowerCase().includes("egg")) allergens.push("eggs");
      if (ingredientsStr.toLowerCase().includes("soy")) allergens.push("soy");
      if (ingredientsStr.toLowerCase().includes("nut") || ingredientsStr.toLowerCase().includes("almond") || ingredientsStr.toLowerCase().includes("cashew")) allergens.push("nuts");

      const createdDate = randomDate(30, now);

      products.push({
        barcode,
        name: name.slice(0, 200),
        brand,
        category,
        imageUrl: `https://images.openfoodfacts.net/images/products/000/000/000/${csvProductCount.toString().padStart(4, "0")}/front_en.1.400.jpg`,
        source: Source.SEARCH,
        extractedText: ingredientsStr.slice(0, 500),
        structuredIngredients,
        analysis: {
          color: overallScore >= 75 ? "#4ade80" : overallScore >= 55 ? "#facc15" : overallScore >= 40 ? "#fb92b2" : "#f97316",
          matchedIngredients: scored.matched,
          score: overallScore,
          unknownIngredients: scored.unknown,
        },
        scores: {
          realness: Math.floor(overallScore * 0.9),
          goodness: Math.floor(overallScore * 0.8),
          harmness: 100 - Math.floor(overallScore * 0.8),
          overall: overallScore,
        },
        verdict: getVerdictFromScore(overallScore),
        nutriments: Object.keys(nutriments).length > 0 ? nutriments : null,
        nutriscoreGrade,
        servingSize: `${row[servingCol] || 100}g`,
        allergens: allergens.length > 0 ? allergens : null,
        novaGroup: allergens.length > 3 ? 4 : 3,
        nutriscoreScore: overallScore,
        alternatives: [],
        createdBy: productCreators[(csvProductCount - 1) % productCreators.length],
        updatedBy: null,
        timesScanned: Math.floor(Math.random() * 1000) + 1,
        lastScannedAt: createdDate,
        createdAt: createdDate,
        updatedAt: createdDate,
      });
    }
  } catch (e: any) {
    console.log(`   Warning: ${csvPath} - ${e.message?.slice(0, 100)}`);
  }
}

// Insert CSV products
if (products.length > 0) {
  const batchSize = 50;
  for (let i = 0; i < products.length; i += batchSize) {
    const batch = products.slice(i, i + batchSize);
    try {
      await Product.insertMany(batch, { ordered: false });
      console.log(`   Imported batch ${i / batchSize + 1}: ${batch.length} products`);
    } catch (e: any) {
      console.log(`   Batch ${i / batchSize + 1} error: ${e.message?.slice(0, 200)}`);
      for (const p of batch) {
        try {
          await Product.create(p);
        } catch (err: any) {
          console.log(`   Failed: "${p.name}" - ${err.message?.slice(0, 100)}`);
        }
      }
    }
  }
  console.log(`✅ Imported ${products.length} products from CSV files\n`);
}

// ═══════════════════════════════════════════════════════
// 3. UPDATE REQUESTS (proposals) - for review queue analytics
// ═══════════════════════════════════════════════════════
console.log("📝 Seeding update requests (proposals)...");
const allProducts = await Product.find().limit(20);
const updateRequests: any[] = [];

for (let i = 0; i < 15; i++) {
  const product = allProducts[i % allProducts.length];
  const proposer = users[i % users.length];
  const reviewer = users[i % 2 === 0 ? 0 : 1];

  const statuses = [UpdateStatus.PENDING, UpdateStatus.APPROVED, UpdateStatus.REJECTED];
  const status = i < 5 ? statuses[0] : statuses[Math.floor(Math.random() * 3)];

  const reviewDate = status !== UpdateStatus.PENDING
    ? new Date(product.createdAt.getTime() + Math.random() * 86400000)
    : null;

  updateRequests.push({
    product: product._id,
    requestedBy: proposer._id,
    changes: { name: `${product.name} (Updated)`, brand: `${product.brand} Revised` },
    reason: "Updated brand name after manufacturer recall",
    status,
    reviewedBy: status !== UpdateStatus.PENDING ? reviewer._id : null,
    reviewNote: status === UpdateStatus.APPROVED ? "Approved - verified with supplier" :
                status === UpdateStatus.REJECTED ? "Rejected - insufficient evidence" : null,
    reviewedAt: reviewDate,
    createdAt: new Date(product.createdAt.getTime() + Math.random() * 86400000),
    updatedAt: new Date(),
  });
}

await UpdateRequest.insertMany(updateRequests);
console.log(`   Created ${updateRequests.length} update requests (${updateRequests.filter(r => r.status === UpdateStatus.PENDING).length} pending, ${updateRequests.filter(r => r.status !== UpdateStatus.PENDING).length} reviewed)\n`);

// ═══════════════════════════════════════════════════════
// 4. COMPLAINTS (tickets) - for analytics charts
// ═══════════════════════════════════════════════════════
console.log("🎫 Seeding complaints (tickets)...");

const complaintCategories = Object.values(ComplaintCategory);
const complaintStatuses = Object.values(ComplaintStatus);

const complaints: any[] = [];
const sampleDescriptions = [
  "This product shows incorrect nutritional information compared to packaging.",
  "The barcode scan returns wrong product details.",
  "Request to delete this product - it's discontinued.",
  "Wrong ingredient classification - please review.",
  "There's a bug in the scan functionality on mobile.",
  "Feature request: add multi-language support.",
  "The product data seems outdated, please update.",
  "Ingredient classification is causing incorrect health scores.",
  "Request to remove this harmful product from database.",
  "The supervisor did not respond to my update proposal in time.",
];

function resolvedDate(d: Date) {
  const r = new Date(d);
  r.setHours(r.getHours() + Math.floor(Math.random() * 48));
  return r;
}

for (let i = 0; i < 25; i++) {
  const category = complaintCategories[Math.floor(Math.random() * complaintCategories.length)];
  const status = complaintStatuses[Math.floor(Math.random() * complaintStatuses.length)];
  const hasUser = i < 20;
  const createdDate = randomDate(30, now);

  complaints.push({
    subject: sampleDescriptions[i % sampleDescriptions.length].slice(0, 100),
    description: sampleDescriptions[i % sampleDescriptions.length],
    category,
    relatedProduct: allProducts.length > 0 ? allProducts[i % allProducts.length]._id : null,
    relatedIngredient: i % 4 === 0 ? "sugar" : null,
    relatedRequest: null,
    raisedBy: hasUser ? users[i % users.length]._id : null,
    guestName: hasUser ? null : "Guest User",
    guestEmail: hasUser ? null : `guest${i}@example.com`,
    status,
    assignedTo: (status === ComplaintStatus.IN_REVIEW || status === ComplaintStatus.RESOLVED)
      ? (i % 2 === 0 ? admin._id : supervisor._id)
      : null,
    actionTaken: status === ComplaintStatus.RESOLVED ? "Product data updated, verified by admin." : null,
    resolutionNote: status === ComplaintStatus.RESOLVED
      ? "Thank you for reporting. We have updated the product information."
      : null,
    resolvedBy: status === ComplaintStatus.RESOLVED ? (i % 3 === 0 ? admin._id : supervisor._id) : null,
    resolvedAt: status === ComplaintStatus.RESOLVED ? resolvedDate(createdDate) : null,
    createdAt: createdDate,
    updatedAt: new Date(),
  });
}

await Complaint.insertMany(complaints);
console.log(`   Created ${complaints.length} complaints (${complaints.filter(c => c.raisedBy === null).length} guest complaints)\n`);

// ═══════════════════════════════════════════════════════
// 5. SUPERVISOR REQUESTS
// ═══════════════════════════════════════════════════════
console.log("📋 Seeding supervisor requests...");

const supervisorMessages = [
  "I have 2 years experience as a nutritionist and would love to help review products.",
  "Experienced food technologist looking to contribute to community product review.",
  "Former quality assurance specialist in food industry, interested in this role.",
  "Nutrition student with passion for healthy food evaluation. Seeking volunteer role.",
  "Retired dietician with 15 years of experience, want to help the community.",
  "Community health worker interested in reviewing food products for local markets.",
];

const supervisorRequests: any[] = [];

for (let i = 0; i < 6; i++) {
  const status = i < 2 ? SupervisorRequestStatus.PENDING : i < 4 ? SupervisorRequestStatus.APPROVED : SupervisorRequestStatus.REJECTED;

  supervisorRequests.push({
    name: `Supervisor Applicant ${i + 1}`,
    email: `applicant${i}@example.com`,
    passwordHash: await hashPassword("Applicant@123"),
    organization: i % 2 === 0 ? "Local Health NGO" : "University Nutrition Dept",
    experience: `${(i + 1) * 2} years experience in food safety and quality control`,
    message: supervisorMessages[i % supervisorMessages.length],
    status,
    reviewedBy: status === SupervisorRequestStatus.PENDING ? null : admin._id,
    reviewNote: status === SupervisorRequestStatus.APPROVED
      ? "Welcome aboard! Please review the supervisor guidelines."
      : status === SupervisorRequestStatus.REJECTED
        ? "Insufficient experience for this role. Please reapply after gaining more experience."
        : null,
    reviewedAt: status === SupervisorRequestStatus.PENDING ? null : new Date(),
    createdAt: randomDate(30, now),
    updatedAt: new Date(),
  });
}

await SupervisorRequest.insertMany(supervisorRequests);
console.log(`   Created ${supervisorRequests.length} supervisor requests (2 pending, 2 approved, 2 rejected)\n`);

// ═══════════════════════════════════════════════════════
// 6. INGREDIENTS DB (for ML)
// ═══════════════════════════════════════════════════════
console.log("🧪 Seeding ingredients database...");

const ingredientsDb: Record<string, any> = {
  // Good ingredients
  "water": { category: "good", bonus: 5, reason: "Essential for hydration" },
  "milk": { category: "good", bonus: 5, reason: "Good source of protein and calcium" },
  "whole wheat flour": { category: "good", bonus: 8, reason: "Rich in fiber, more nutritious than refined flour" },
  "oats": { category: "good", bonus: 8, reason: "High in soluble fiber, helps lower cholesterol" },
  "gram meal": { category: "good", bonus: 5, reason: "Plant protein source, high in fiber" },
  "almonds": { category: "good", bonus: 7, reason: "Healthy fats, protein, and vitamin E" },
  "honey": { category: "good", bonus: 3, reason: "Natural sweetener with antioxidants" },
  "brown rice": { category: "good", bonus: 4, reason: "Whole grain with fiber and nutrients" },
  "green tea leaves": { category: "good", bonus: 6, reason: "Rich in antioxidants (EGCG), boosts metabolism" },
  "coconut water": { category: "good", bonus: 4, reason: "Natural electrolytes, low calorie hydration" },
  "quinoa": { category: "good", bonus: 7, reason: "Complete protein with all essential amino acids" },
  "soybeans": { category: "good", bonus: 6, reason: "Plant-based protein with isoflavones" },
  "spinach": { category: "good", bonus: 8, reason: "High in iron, vitamins A, C, K and folate" },
  "carrot": { category: "good", bonus: 5, reason: "Rich in beta-carotene (vitamin A) and fiber" },
  "chicken breast": { category: "good", bonus: 7, reason: "Lean protein, low in saturated fat" },
  "chicken": { category: "good", bonus: 6, reason: "Lean protein source" },
  "turmeric": { category: "good", bonus: 6, reason: "Powerful anti-inflammatory properties" },
  "ginger": { category: "good", bonus: 5, reason: "Anti-inflammatory and aids digestion" },
  "garlic": { category: "good", bonus: 5, reason: "Heart health benefits, immune booster" },
  "protein isolate": { category: "good", bonus: 5, reason: "Concentrated protein without fat or carbs" },
  "cocoa mass": { category: "good", bonus: 4, reason: "Dark chocolate base with flavonoids" },
  "banana": { category: "good", bonus: 4, reason: "Good source of potassium and natural sugars" },
  "apple": { category: "good", bonus: 3, reason: "Fiber and vitamin C, low calorie" },
  "yogurt": { category: "good", bonus: 5, reason: "Probiotics for gut health" },
  "rice": { category: "neutral", penalty: 1, reason: "Basic carbohydrate source" },
  "oatmeal": { category: "good", bonus: 4, reason: "Rich in soluble fiber" },

  // Neutral ingredients
  "corn grits": { category: "neutral", penalty: 1, reason: "Processed cereal grain" },
  "rice meal": { category: "neutral", penalty: 0, reason: "Source of carbohydrates" },
  "vegetable oil": { category: "neutral", penalty: 3, reason: "Depends on processing method" },
  "pasta": { category: "neutral", penalty: 2, reason: "Refined carbohydrate source" },
  "sunflower oil": { category: "neutral", penalty: 2, reason: "Contains omega-6 fatty acids" },

  // Harmful ingredients
  "sugar": { category: "harmful", penalty: 15, reason: "High sugar content is bad for health - causes obesity, diabetes" },
  "palm oil": { category: "harmful", penalty: 12, reason: "High in saturated fat, raises LDL cholesterol" },
  "palmolein": { category: "harmful", penalty: 15, reason: "Highly processed with trans fats" },
  "ghee": { category: "harmful", penalty: 8, reason: "High in saturated fat" },
  "butter": { category: "harmful", penalty: 7, reason: "High in saturated fat and cholesterol" },
  "trans fat": { category: "harmful", penalty: 18, reason: "Extremely harmful to heart health" },
  "high fructose corn syrup": { category: "harmful", penalty: 16, reason: "Linked to obesity and liver damage" },
  "sodium nitrate": { category: "harmful", penalty: 14, reason: "Preservative linked to cancer risk" },
  "artificial coloring": { category: "harmful", penalty: 10, reason: "May cause allergies and hyperactivity" },
  "monosodium glutamate": { category: "harmful", penalty: 8, reason: "Can cause headaches and nausea" },
  "carbonated water": { category: "harmful", penalty: 5, reason: "May contribute to dental erosion" },
  "wheat flour": { category: "harmful", penalty: 6, reason: "Refined flour with low fiber" },
  "caramel": { category: "harmful", penalty: 8, reason: "Processed sugar derivative" },
  "hydrogenated oil": { category: "harmful", penalty: 17, reason: "Contains trans fats" },

  // Warning ingredients
  "salt": { category: "warning", penalty: 8, reason: "Too much causes hypertension" },
  "sodium chloride": { category: "warning", penalty: 8, reason: "Too much causes hypertension" },
  "caffeine": { category: "warning", penalty: 6, reason: "High doses cause anxiety and sleep issues" },
  "alcohol": { category: "warning", penalty: 10, reason: "Alcohol consumption should be limited" },
  "artificial sweetener": { category: "warning", penalty: 7, reason: "May affect gut microbiome" },
  "cream": { category: "warning", penalty: 6, reason: "High in saturated fat, consume in moderation" },
};

writeFileSync(ingredientsDbPath, JSON.stringify(ingredientsDb, null, 2) + "\n");
console.log("   Ingredients DB written\n");

// ═══════════════════════════════════════════════════════
// Summary
// ═══════════════════════════════════════════════════════
await mongoose.disconnect();
console.log("\n✅ Seeding complete!");
console.log("═".repeat(60));
console.log("Demo Credentials:");
console.log("  Admin:       admin@nutrivision.local / Admin@123");
console.log("  Supervisor:  supervisor@nutrivision.local / Supervisor@123");
console.log("  User:        user@nutrivision.local / User@123");
console.log("═".repeat(60));
console.log("Supervisors:");
for (const s of additionalSupervisors) console.log(`  ${s.name}: ${s.email} / ${s.password}`);
console.log("═".repeat(60));
console.log("Regular Users:");
for (const u of additionalUsers) console.log(`  ${u.name}: ${u.email} / ${u.password}`);
console.log("═".repeat(60));
console.log("Data Summary:");
console.log(`  Users: ${users.length}`);
console.log(`  Products: ${products.length} (from CSV)`);
console.log(`  Update Requests: ${updateRequests.length}`);
console.log(`  Complaints: ${complaints.length}`);
console.log(`  Supervisor Requests: ${supervisorRequests.length}`);
console.log(`  Ingredients: ${Object.keys(ingredientsDb).length}`);
console.log("═".repeat(60));
console.log("OpenRouter Model: inclusionai/ling-3.0-flash-fin:free");

process.exit(0);