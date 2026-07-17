// ═══════════════════════════════════════════════════════
// FILE: src/ofc.service.ts
// Open Food Facts API → Our Format Converter
// 
// WHAT IT DOES:
//   1. Calls OFC API
//   2. Extracts ONLY needed fields (ignores 95% garbage)
//   3. Converts OFC ingredients → Our structured format
//   4. Returns clean data ready for ML + DB
//
// WHY SEPARATE FILE:
//   OFC response is 500+ fields of garbage
//   This file handles ALL that mess in one place
//   Routes file stays clean
// ═══════════════════════════════════════════════════════

const OFC_PRODUCT_URL = "https://world.openfoodfacts.net/api/v2/product";
const OFC_SEARCH_URL = "https://world.openfoodfacts.net/cgi/search.pl";


// ───────────────────────────────────────────────────────────────
// WHAT WE NEED FROM OFC (out of 500+ fields)
// ───────────────────────────────────────────────────────────────

interface OFCProduct {
  code: string;
  product_name: string;
  product_name_en: string;
  brands: string;
  categories: string;
  image_url: string;
  serving_size: string;
  product_quantity: string;
  ingredients_text: string;
  ingredients_text_en: string;
  ingredients: OFCIngredient[];
  nutriments: OFCNutriment;
  nutriscore_grade: string;
  nutriscore_score: number;
  allergens: string;
  nova_group: number;
}

interface OFCIngredient {
  id: string;
  text: string;
  percent_estimate: number;
  percent_min: number;
  percent_max: number;
  vegan?: string;
  vegetarian?: string;
  ingredients?: OFCIngredient[];  // sub-ingredients like "Invert Syrup (Glucose)"
}

interface OFCNutriment {
  "energy-kcal_100g"?: number;
  proteins_100g?: number;
  carbohydrates_100g?: number;
  fat_100g?: number;
  "saturated-fat_100g"?: number;
  sugars_100g?: number;
  sodium_100g?: number;
  fiber_100g?: number;
  [key: string]: number | undefined;
}


// ───────────────────────────────────────────────────────────────
// OUR CLEAN OUTPUT (what goes to ML + DB)
// ───────────────────────────────────────────────────────────────

export interface CleanProductData {
  barcode: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  servingSize: string | null;
  allergens: string[] | null;
  novaGroup: number | null;
  nutriscoreGrade: string | null;
  nutriscoreScore: number | null;
  nutriments: Record<string, number> | null;

  // For ML model
  ingredientsText: string;               // raw text "Wheat Flour, Sugar..."
  structuredIngredients: StructuredIngredient[];

  // Source info (for DB)
  source: "barcode" | "search";
  ofcRawIngredients: OFCIngredient[];   // keep original for reference
}

export interface StructuredIngredient {
  name: string;
  position: number;
  value: number | null;
  unit: "%" | "g" | "mg" | null;
}


// ═══════════════════════════════════════════════════════════════
// MAIN FUNCTION: Fetch by Barcode
// ═══════════════════════════════════════════════════════════════

export async function fetchByBarcode(barcode: string): Promise<CleanProductData> {
  const res = await fetch(`${OFC_PRODUCT_URL}/${barcode}.json`);
  const data: any = await res.json();

  if (data.status !== 1) {
    throw new Error("Product not found in Open Food Facts");
  }

  return extractFromOFC(data.product, "barcode");
}


// ═══════════════════════════════════════════════════════════════
// MAIN FUNCTION: Fetch by Name Search
// ═══════════════════════════════════════════════════════════════

export async function fetchByName(query: string): Promise<CleanProductData> {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: "1",
    countries: "india",
  });

  const res = await fetch(`${OFC_SEARCH_URL}?${params}`);
  const data: any = await res.json();

  if (!data.products?.length) {
    throw new Error("Product not found in Open Food Facts");
  }

  // Take first result
  const firstProduct = data.products[0];
  if (!firstProduct) {
    throw new Error("No products found in search results");
  }
  return extractFromOFC(firstProduct, "search");
}


// ═══════════════════════════════════════════════════════════════
// CORE: Extract only what we need from OFC mess
// ═══════════════════════════════════════════════════════════════

function extractFromOFC(p: OFCProduct, source: "barcode" | "search"): CleanProductData {

  // ── Basic info ──
  const name = p.product_name_en || p.product_name || "Unknown";
  const brand = clean(p.brands) || null;

  // Category: "en:snacks,en:sweet-snacks,en:biscuits" → "Biscuits"
  const category = extractCategory(p.categories);

  // Image: OFC URLs are like "//image.openfoodfacts.org/..."
  let imageUrl = clean(p.image_url) || null;
  if (imageUrl && !imageUrl.startsWith("http")) {
    imageUrl = "https:" + imageUrl;
  }

  // Serving size: "15g" → keep as-is
  const servingSize = clean(p.serving_size) || clean(p.product_quantity) || null;

  // Allergens: "gluten, milk" → ["gluten", "milk"]
  const allergens = p.allergens
    ? p.allergens.split(",").map((a) => clean(a)).filter(Boolean)
    : null;

  // Nutriscore: "d" → "d", score: 12 → 12
  let nutriscoreGrade = clean(p.nutriscore_grade) || null;
  if (nutriscoreGrade === "not-applicable") nutriscoreGrade = null;
  const nutriscoreScore = (p.nutriscore_score != null && p.nutriscore_score >= 0) ? p.nutriscore_score : null;

  // NOVA group: 4 = ultra-processed
  const novaGroup = p.nova_group || null;

  // ── Ingredients text (raw) ──
  const ingredientsText = clean(p.ingredients_text_en) || clean(p.ingredients_text) || "";

  // ── Nutriments (only per 100g values) ──
  const nutriments = extractNutriments(p.nutriments);

  // ── Structured ingredients (THE GOLD!) ──
  const { structured, ofcRaw } = buildStructuredIngredients(p.ingredients);

  return {
    barcode: clean(p.code) || null,
    name,
    brand,
    category,
    imageUrl,
    servingSize,
    allergens,
    novaGroup,
    nutriscoreGrade,
    nutriscoreScore,
    nutriments,
    ingredientsText,
    structuredIngredients: structured,
    ofcRawIngredients: ofcRaw,
    source,
  };
}


// ═══════════════════════════════════════════════════════════════
// HELPER: Build structured ingredients from OFC array
// ═══════════════════════════════════════════════════════════════
//
// OFC gives:
//   { text: "Wheat Flour", percent_estimate: 60, percent_min: 20, percent_max: 100 }
//   { text: "Invert Syrup", ingredients: [{ text: "Glucose", ... }] }
//
// We need:
//   { name: "wheat flour", position: 0, value: 60, unit: "%" }
//
// ═══════════════════════════════════════════════════════════════

function buildStructuredIngredients(
  ofcIngredients: OFCIngredient[]
): { structured: StructuredIngredient[]; ofcRaw: OFCIngredient[] } {

  if (!ofcIngredients?.length) {
    return { structured: [], ofcRaw: [] };
  }

  const structured: StructuredIngredient[] = [];
  const ofcRaw: OFCIngredient[] = [];

  let position = 0;

  for (const ing of ofcIngredients) {

    // ── Clean the name ──
    // "en:wheat-flour" → "wheat flour"
    // "Wheat Flour" → "wheat flour"
    let name = clean(ing.text) || clean(ing.id?.replace("en:", ""));

    if (!name || name.length < 2) continue;

    // Remove bracket content from name
    name = name.replace(/\(.*?\)/g, "").trim();
    if (name.length < 2) continue;

    // ── Get quantity ──
    // OFC gives percent_estimate! USE IT!
    let value: number | null = null;
    let unit: "%" | "g" | "mg" | null = null;

    if (ing.percent_estimate != null && ing.percent_estimate > 0) {
      // BEST CASE: OFC gives percentage estimate!
      value = Math.round(ing.percent_estimate * 100) / 100; // 2 decimal max
      unit = "%";
    }
    // If no percent_estimate, value stays null
    // Scoring engine will use position-based estimate

    structured.push({ name, position, value, unit });
    ofcRaw.push(ing);

    // ── Handle sub-ingredients ──
    // Example: "Invert Syrup (Glucose)" → OFC gives nested ingredients
    if (ing.ingredients?.length) {
      for (const sub of ing.ingredients) {
        let subName = clean(sub.text) || clean(sub.id?.replace("en:", ""));
        if (!subName || subName.length < 2) continue;
        subName = subName.replace(/\(.*?\)/g, "").trim();
        if (subName.length < 2) continue;

        let subValue: number | null = null;
        let subUnit: "%" | "g" | "mg" | null = null;

        if (sub.percent_estimate != null && sub.percent_estimate > 0) {
          subValue = Math.round(sub.percent_estimate * 100) / 100;
          subUnit = "%";
        }

        // Sub-ingredients get SAME position as parent
        // (they're part of the same ingredient)
        structured.push({
          name: subName,
          position,
          value: subValue,
          unit: subUnit,
        });
        ofcRaw.push(sub);
      }
    }

    position++;
  }

  return { structured, ofcRaw };
}


// ═══════════════════════════════════════════════════════════════
// HELPER: Extract only per-100g nutriments
// ═══════════════════════════════════════════════════════════════
//
// OFC gives: "energy-kcal_100g": 454, "proteins_100g": 6.9, ...
// We want: { energy_kcal: 454, proteins: 6.9, ... }
// ═══════════════════════════════════════════════════════════════

function extractNutriments(n: OFCNutriment): Record<string, number> | null {
  if (!n) return null;

  const clean: Record<string, number> = {};
  const keys = [
    "energy-kcal_100g",
    "proteins_100g",
    "carbohydrates_100g",
    "fat_100g",
    "saturated-fat_100g",
    "sugars_100g",
    "sodium_100g",
    "fiber_100g",
  ];

  for (const key of keys) {
    if (n[key] != null && n[key] > 0) {
      // "energy-kcal_100g" → "energy_kcal"
      const cleanKey = key.replace("_100g", "");
      clean[cleanKey] = n[key]!;
    }
  }

  return Object.keys(clean).length > 0 ? clean : null;
}


// ═══════════════════════════════════════════════════════════════
// HELPER: Extract clean category name
// ═══════════════════════════════════════════════════════════════
//
// Input: "en:snacks,en:sweet-snacks,en:biscuits-and-cakes,en:biscuits"
// Output: "Biscuits"
// ═══════════════════════════════════════════════════════════════

function extractCategory(categories: string): string | null {
  if (!categories) return null;

  const parts = categories.split(",").map((c) => c.trim());

  // Take LAST meaningful category (most specific)
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = (parts[i] ?? "").replace("en:", "").trim();
    // Skip generic ones like "snacks", "known"
    if (part.length > 3 && !["known", "unknown", "to-be-completed"].includes(part)) {
      // Capitalize first letter
      return part.charAt(0).toUpperCase() + part.slice(1);
    }
  }

  return null;
}


// ═══════════════════════════════════════════════════════════════
// HELPER: Clean string
// ═══════════════════════════════════════════════════════════════

function clean(s: string | undefined | null): string {
  if (!s) return "";
  return s.trim().replace(/\s+/g, " ");
}
