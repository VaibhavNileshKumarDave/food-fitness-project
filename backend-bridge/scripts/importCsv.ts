// ═══════════════════════════════════════════════════════
// CSV Import Script — imports products from packaged_foods_india CSV
// Parses CSV → MongoDB products with health scores based on ingredients
// Run: bun run scripts/importCsv.ts
// ═══════════════════════════════════════════════════════

import mongoose from "mongoose";
import { readFileSync, readdirSync } from "fs";
import { resolve } from "path";
import { Product, Source, IngredientCategory, VerdictLabel, VerdictColor, VerdictEmoji } from "../models/products";
import { User, Role } from "../models/user";
import { hashPassword } from "../utils/auth";

const MONGO = process.env.MONGO_URI || process.env.MONGO_URL;
if (!MONGO) throw new Error("MONGO_URI / MONGO_URL is not set");

// ── Connect ──
await mongoose.connect(MONGO);
console.log("✅ Connected to MongoDB\n");

// ── Helper: parse CSV line (handles quoted fields with commas) ──
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let inQuotes = false;
  let currentField = "";

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (text[i + 1] === '"') {
        currentField += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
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

// ── Load ingredients DB for scoring ──
const ingredientsDbPath = resolve(import.meta.dir, "../../backend-ml/data/ingredients_db.json");
const ingredientFile = readFileSync(ingredientsDbPath, "utf-8");
const ING_DB: Record<string, any> = JSON.parse(ingredientFile);

// ── Helper: classify ingredient ──
function classifyIngredient(name: string): { category: string; reason: string } | null {
  const clean = name.toLowerCase().trim();

  // Check direct match
  if (ING_DB[clean]) {
    return { category: ING_DB[clean].category, reason: ING_DB[clean].reason };
  }

  // Check partial match
  for (const key of Object.keys(ING_DB)) {
    if (clean.includes(key) || key.includes(clean)) {
      return { category: ING_DB[key].category, reason: ING_DB[key].reason };
    }
  }

  // Default classification based on keywords
  const harmful = ["sugar", "sweetener", "syrup", "high fructose", "corn syrup", "palm oil", "ghee", "butter", "trans fat", "hydrogenated", "sodium nitrate", "artificial color", "artificial flavor", "baking soda", "baking powder", "caramel"];
  const warning = ["salt", "sodium chloride", "caffeine", "alcohol", "artificial sweetener", "preservative", "emulsifier"];
  const good = ["whole grain", "oat", "protein", "fiber", "fruit", "vegetable", "nut", "seed", "milk", "yogurt", "honey", "quinoa", "soybean", "almond", "brown", "organic"];

  for (const kw of harmful) {
    if (clean.includes(kw)) return { category: "harmful", reason: `${name} — harmful additive` };
  }
  for (const kw of warning) {
    if (clean.includes(kw)) return { category: "warning", reason: `${name} — consume in moderation` };
  }
  for (const kw of good) {
    if (clean.includes(kw)) return { category: "good", reason: `${name} — beneficial ingredient` };
  }

  return null; // unknown
}

// ── Helper: score a product ──
function scoreProduct(ingredients: string[], nutriments: any): { overall: number; realness: number; goodness: number; harmness: number; verdict: any } {
  let score = 50; // baseline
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

  // Adjust score based on matched ingredients
  for (const m of matched) {
    if (m.category === "good") score += 5;
    if (m.category === "neutral") score -= 2;
    if (m.category === "harmful") score -= 12;
    if (m.category === "warning") score -= 5;
  }

  // Adjust based on nutrition
  if (nutriments) {
    if (nutriments.sugars_g !== undefined && nutriments.sugars_g > 10) score -= 5;
    if (nutriments.saturated_fat_g !== undefined && nutriments.saturated_fat_g > 5) score -= 3;
    if (nutriments.sodium_mg !== undefined && nutriments.sodium_mg > 300) score -= 3;
    if (nutriments.proteins_100g !== undefined && nutriments.proteins_100g > 5) score += 3;
    if (nutriments.fiber_100g !== undefined && nutriments.fiber_100g > 3) score += 3;
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  const verdict = getVerdict(score);

  return {
    overall: score,
    realness: Math.floor(score * 0.9),
    goodness: score > 50 ? Math.floor(score * 0.8) : Math.floor(score * 0.6),
    harmness: 100 - Math.floor(score * 0.8),
    verdict,
    matched,
    unknown,
  };
}

function getVerdict(score: number) {
  if (score >= 75) return {
    label: VerdictLabel.EXCELLENT, color: VerdictColor.EXCELLENT, emoji: VerdictEmoji.EXCELLENT,
    message: "This product has mostly real, natural ingredients!",
  };
  if (score >= 55) return {
    label: VerdictLabel.GOOD, color: VerdictColor.GOOD, emoji: VerdictEmoji.GOOD,
    message: "Decent product with some minor concerns.",
  };
  if (score >= 40) return {
    label: VerdictLabel.MODERATE, color: VerdictColor.MODERATE, emoji: VerdictEmoji.MODERATE,
    message: "Mixed ingredients — consume in moderation.",
  };
  if (score >= 25) return {
    label: VerdictLabel.CAUTION, color: VerdictColor.CAUTION, emoji: VerdictEmoji.CAUTION,
    message: "Contains harmful additives. Limit consumption.",
  };
  return {
    label: VerdictLabel.AVOID, color: VerdictColor.AVOID, emoji: VerdictEmoji.AVOID,
    message: "Highly processed with harmful ingredients. Best avoided!",
  };
}

// ── Parse ingredients string ──
function parseIngredients(ingStr: string): Array<{ name: string; value: number | null; unit: string | null }> {
  if (!ingStr || ingStr === "NULL" || typeof ingStr !== "string") return [];

  // Split by comma, handle parentheses
  const parts = ingStr.split(",").map(p => p.trim()).filter(p => p.length > 0);

  return parts.map((part, i) => {
    // Extract quantity if present
    const qtyMatch = part.match(/(\d+(?:\.\d+)?)\s*(g|mg|%|kg|ml|pcs|tablet|capsule)/i);
    const value = qtyMatch ? parseFloat(qtyMatch[1]) : null;
    const unit = qtyMatch ? qtyMatch[2].toLowerCase() : null;

    // Clean ingredient name - remove percentages, quantities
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

// ── Generate barcode ──
function generateBarcode(category: string, index: number): string {
  // Generate a 13-digit barcode based on category + index
  const prefixes: Record<string, string> = {
    "BISCUIT": "89010580",
    "NOODLES": "89010580",
    "BEVERAGES": "89010580",
    "SNACKS": "89060320",
    "DAIRY": "01234567",
    "BAKERY": "01111111",
    "SWEETENERS": "09876543",
    "OILS": "89010580",
    "SPIRITS": "89010580",
    "CONFACTIONERY": "01234567",
    "COOKING": "89010580",
    "CANNED": "89010580",
    "READY": "89010580",
    "BABY": "89010580",
    "PERSONAL": "89010580",
    "HEALTH": "89010580",
    "FROZEN": "89010580",
    "SAUCE": "89010580",
    "SPICE": "89010580",
    "HONEY": "09876543",
    "SPREAD": "07350000",
    "MIXER": "01234567",
    "INSTANT": "89010580",
    "BREAKFAST": "03000000",
    "CONFECTIONERY": "01234567",
    "ICE": "89010580",
    "PIZZA": "01234567",
    "PASTA": "89060320",
    "RICE": "89010580",
    "LEAVES": "89010580",
    "PICKLE": "89010580",
    "CHIPS": "89060320",
    "CORN": "89010580",
    "SWEET": "09876543",
    "DRINKS": "01234567",
  };

  const prefix = prefixes[category.toUpperCase()] || "89010580";
  return `${prefix}${String(index).padStart(6, "0")}`;
}

// ── Determine nutriscore grade ──
function getNutriScore(score: number): string {
  if (score >= 80) return "a";
  if (score >= 60) return "b";
  if (score >= 45) return "c";
  if (score >= 30) return "d";
  return "e";
}

// ── Clear existing products ──
console.log("🧹 Clearing existing products...");
await Product.deleteMany({});
console.log("   Cleared!\n");

// ── Find admin user ──
const admin = await User.findOne({ role: Role.ADMINISTRATOR });
if (!admin) throw new Error("No admin user found. Run seed first.");

// ── Find a supervisor for createdBy ──
const supervisor = await User.findOne({ role: Role.SUPERVISOR });
const user = await User.findOne({ role: Role.USER });

// ── Import products from CSV ──
const csvPath = resolve(import.meta.dir, "../../packaged_foods_india-Ieivcg.csv");
const csvText = readFileSync(csvPath, "utf-8");
const rows = parseCSV(csvText);

if (rows.length < 2) {
  console.log("No data rows found in CSV");
  process.exit(0);
}

// Find column indices from header
const headers = rows[0];
const colIdx: Record<string, number> = {};
headers.forEach((h, i) => { colIdx[h.trim().toLowerCase().replace(/\s+/g, "_")] = i; });

const nameCol = colIdx["item_name"] ?? colIdx["Item name"] ?? 1;
const brandCol = colIdx["brand_name"] ?? 2;
const categoryCol = colIdx["category"] ?? 3;
const subCatCol = colIdx["sub_category"] ?? 4;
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

console.log(`📊 Importing products from CSV...`);
console.log(`   Headers: ${headers.join(", ")}`);
console.log(`   Data rows: ${rows.length - 1}\n`);

// Limit to 100 products for demo
const limit = 100;
const dataRows = rows.slice(1, 1 + limit);
const products: any[] = [];

let count = 0;
for (const row of dataRows) {
  if (row.length < 20) continue;

  const name = row[nameCol]?.trim();
  const brand = row[brandCol]?.trim() || null;
  const category = row[categoryCol]?.trim() || "Uncategorized";

  if (!name || name === "NULL") continue;

  count++;
  const barcode = generateBarcode(category, count);
  const ingredientsStr = row[ingredientsCol] || "";
  const parsedIngredients = parseIngredients(ingredientsStr);
  const structuredIngredients = parsedIngredients.slice(0, 15); // limit

  // Build nutriments
  const nutriments: any = {};
  if (row[caloriesCol]) nutriments.energy_kcal_100g = parseFloat(row[caloriesCol]);
  if (row[carbsCol]) nutriments.carbohydrates_100g = parseFloat(row[carbsCol]);
  if (row[proteinCol]) nutriments.proteins_100g = parseFloat(row[proteinCol]);
  if (row[fatCol]) nutriments.fat_100g = parseFloat(row[fatCol]);
  if (row[satFatCol]) nutriments.saturated_fat_100g = parseFloat(row[satFatCol]);
  if (row[sugarCol]) nutriments.sugars_100g = parseFloat(row[sugarCol]);
  if (row[sodiumCol]) nutriments.sodium_100g = parseFloat(row[sodiumCol]) / 1000; // mg→g
  if (row[fiberCol]) nutriments.fiber_100g = parseFloat(row[fiberCol]);
  if (row[cholesterolCol]) nutriments.cholesterol_100g = parseFloat(row[cholesterolCol]);
  if (row[calciumCol]) nutriments.calcium_mg = parseFloat(row[calciumCol]);
  if (row[ironCol]) nutriments.iron_mg = parseFloat(row[ironCol]);

  // Classify ingredients
  const ingredientNames = structuredIngredients.map(si => si.name);
  const scored = scoreProduct(ingredientNames, nutriments);

  // Build matched ingredients from classification
  const matchedIngredients: any[] = [];
  for (const m of scored.matched || []) {
    matchedIngredients.push(m);
  }

  const overallScore = scored.overall;
  const nutriscoreGrade = getNutriScore(overallScore);

  // Determine allergens from ingredients
  const allergens: string[] = [];
  if (ingredientsStr.toLowerCase().includes("milk") || ingredientsStr.toLowerCase().includes("dairy")) allergens.push("milk");
  if (ingredientsStr.toLowerCase().includes("gluten") || ingredientsStr.toLowerCase().includes("wheat") || ingredientsStr.toLowerCase().includes("flour")) allergens.push("gluten");
  if (ingredientsStr.toLowerCase().includes("egg")) allergens.push("eggs");
  if (ingredientsStr.toLowerCase().includes("soy")) allergens.push("soy");
  if (ingredientsStr.toLowerCase().includes("nut") || ingredientsStr.toLowerCase().includes("almond") || ingredientsStr.toLowerCase().includes("cashew")) allergens.push("nuts");

  const createdDate = new Date();
  createdDate.setDate(createdDate.getDate() - Math.floor(Math.random() * 30));

  const product = {
    barcode,
    name: name.slice(0, 200),
    brand,
    category,
    imageUrl: `https://images.openfoodfacts.net/images/products/000/000/000/${count.toString().padStart(4, "0")}/front_en.1.400.jpg`,
    source: Source.SEARCH,
    extractedText: ingredientsStr.slice(0, 500),
    structuredIngredients,
    analysis: {
      color: overallScore >= 75 ? "#4ade80" : overallScore >= 55 ? "#facc15" : overallScore >= 40 ? "#fb92b2" : "#f97316",
      matchedIngredients: matchedIngredients,
      score: overallScore,
      unknownIngredients: scored.unknown || [],
    },
    scores: {
      realness: scored.realness,
      goodness: scored.goodness,
      harmness: scored.harmness,
      overall: overallScore,
    },
    verdict: scored.verdict,
    nutriments: Object.keys(nutriments).length > 0 ? nutriments : null,
    nutriscoreGrade,
    servingSize: `${row[servingCol] || 100}g`,
    allergens: allergens.length > 0 ? allergens : null,
    novaGroup: allergens.length > 3 ? 4 : 3,
    nutriscoreScore: overallScore,
    alternatives: [],
    createdBy: count % 3 === 0 ? admin._id : count % 3 === 1 ? supervisor._id : user._id,
    updatedBy: null,
    timesScanned: Math.floor(Math.random() * 1000) + 1,
    lastScannedAt: createdDate,
    createdAt: createdDate,
    updatedAt: createdDate,
  };

  products.push(product);
}

// Insert in batches of 50
const batchSize = 50;
let imported = 0;
for (let i = 0; i < products.length; i += batchSize) {
  const batch = products.slice(i, i + batchSize);
  try {
    const result = await Product.insertMany(batch);
    imported += result.length;
    console.log(`   Imported batch ${i / batchSize + 1}: ${result.length}/${batch.length} products`);
  } catch (e: any) {
    console.log(`   Batch ${i / batchSize + 1} error: ${e.message?.slice(0, 200)}`);
    // Try inserting one by one to find which ones fail
    for (const p of batch) {
      try {
        await Product.create(p);
        imported++;
      } catch (err: any) {
        console.log(`   Failed: "${p.name}" - ${err.message?.slice(0, 100)}`);
      }
    }
    console.log(`   Imported batch ${i / batchSize + 1} (partial): see errors above`);
  }
}

console.log(`✅ Imported ${imported} products from CSV\n`);

await mongoose.disconnect();
console.log("✅ CSV import complete!");

process.exit(0);