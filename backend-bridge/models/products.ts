// ═══════════════════════════════════════════════════════════════
// FILE: src/models/product.ts
// NutriVision — Complete Mongoose Schemas (Bun + Hono + MongoDB)
// ═══════════════════════════════════════════════════════════════

import mongoose, { Schema, Document, Model, Types } from "mongoose";


// ───────────────────────────────────────────────────────────────
// 1. ENUMS — Fixed values, no typos!
// ───────────────────────────────────────────────────────────────

/** Kya source thi product aayo */
export enum Source {
  BARCODE = "barcode",           // Open Food Facts via barcode
  SEARCH = "search",             // Open Food Facts via name search
  MANUAL_OCR = "manual_ocr",     // User photo → EasyOCR → parse
  MANUAL_TEXT = "manual_text",   // User ne text type karyu
}

/** Ingredient ni category — ML model return kare */
export enum IngredientCategory {
  GOOD = "good",
  NEUTRAL = "neutral",
  WARNING = "warning",
  HARMFUL = "harmful",
}

/** Verdict label — score base par */
export enum VerdictLabel {
  EXCELLENT = "Excellent",
  GOOD = "Good",
  MODERATE = "Moderate",
  CAUTION = "Caution",
  AVOID = "Avoid",
}

/** Verdict color — frontend mate */
export enum VerdictColor {
  EXCELLENT = "#606c38",
  GOOD = "#7a8a4a",
  MODERATE = "#dda15e",
  CAUTION = "#bc6c25",
  AVOID = "#dc3232",
}

/** Verdict emoji */
export enum VerdictEmoji {
  EXCELLENT = "🟢",
  GOOD = "🟢",
  MODERATE = "🟡",
  CAUTION = "🟠",
  AVOID = "🔴",
}

/** Quantity unit types */
export enum QuantityUnit {
  PERCENTAGE = "%",
  GRAM = "g",
  MILLIGRAM = "mg",
}


// ───────────────────────────────────────────────────────────────
// 2. TYPESCRIPT INTERFACES — Hono response type-safety
// ───────────────────────────────────────────────────────────────

/** Ek structured ingredient — parser output */
export interface IStructuredIngredient {
  name: string;           // clean ingredient name
  position: number;       // 0-indexed order
  value: number | null;   // extracted number (37, 25, etc.)
  unit: QuantityUnit | null; // "%", "g", "mg", null
}

/** Ek matched ingredient — ML model output */
export interface IMatchedIngredient {
  category: IngredientCategory;
  ingredient: string;     // "masala seasoning (OCR Match: 'masala')"
  reason: string;         // "Seasoning blend [Index 1: 1.7x Penalty Applied]"
}

/** ML analysis data — `data` field */
export interface IAnalysisData {
  color: string;                      // "Yellow", "Green", "Red"
  matchedIngredients: IMatchedIngredient[];
  score: number;                      // 0-100
  unknownIngredients: string[];       // ["tnkgreidieinis", "iunch flavur"]
}

/** Score breakdown — separate scores */
export interface IScoreBreakdown {
  realness: number;       // 0-100
  goodness: number;       // 0-100
  harmness: number;       // 0-100
  overall: number;        // 0-100
}

/** Verdict object */
export interface IVerdict {
  label: VerdictLabel;
  color: VerdictColor;
  emoji: VerdictEmoji;
  message: string;
}

/** Open Food Facts nutriment data (optional) */
export interface INutriment {
  energy_kcal_100g?: number;
  proteins_100g?: number;
  carbohydrates_100g?: number;
  fat_100g?: number;
  saturated_fat_100g?: number;
  sugars_100g?: number;
  sodium_100g?: number;
  fiber_100g?: number;
  [key: string]: number | undefined;
}

/** Alternative product suggestion */
export interface IAlternative {
  name: string;
  brand?: string;
  score: number;
  reason?: string;
  barcode?: string;
  imageUrl?: string;
}


// ───────────────────────────────────────────────────────────────
// 3. MONGOOSE SUB-SCHEMAS
// ───────────────────────────────────────────────────────────────

/** Structured Ingredient Sub-Schema */
const StructuredIngredientSchema = new Schema<IStructuredIngredient>({
  name: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    minlength: 1,
    maxlength: 200,
    index: true,                          // ingredient name par search
  },
  position: {
    type: Number,
    required: true,
    min: 0,
  },
  value: {
    type: Number,
    default: null,
    min: 0,
  },
  unit: {
    type: String,
    enum: Object.values(QuantityUnit),
    default: null,
  },
}, { _id: false });                       // sub-document ma _id nai chahiye


/** Matched Ingredient Sub-Schema */
const MatchedIngredientSchema = new Schema<IMatchedIngredient>({
  category: {
    type: String,
    enum: Object.values(IngredientCategory),
    required: true,
  },
  ingredient: {
    type: String,
    required: true,
    trim: true,
  },
  reason: {
    type: String,
    required: true,
    trim: true,
  },
}, { _id: false });


/** Score Breakdown Sub-Schema */
const ScoreBreakdownSchema = new Schema<IScoreBreakdown>({
  realness: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  goodness: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  harmness: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  overall: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
}, { _id: false });


/** Verdict Sub-Schema */
const VerdictSchema = new Schema<IVerdict>({
  label: {
    type: String,
    enum: Object.values(VerdictLabel),
    required: true,
  },
  color: {
    type: String,
    required: true,
  },
  emoji: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
  },
}, { _id: false });


/** Nutriment Sub-Schema */
const NutrimentSchema = new Schema<INutriment>({
  energy_kcal_100g: { type: Number, min: 0 },
  proteins_100g: { type: Number, min: 0 },
  carbohydrates_100g: { type: Number, min: 0 },
  fat_100g: { type: Number, min: 0 },
  saturated_fat_100g: { type: Number, min: 0 },
  sugars_100g: { type: Number, min: 0 },
  sodium_100g: { type: Number, min: 0 },
  fiber_100g: { type: Number, min: 0 },
}, { _id: false, strict: false });     // strict: false = extra fields allow


/** Alternative Sub-Schema */
const AlternativeSchema = new Schema<IAlternative>({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  brand: {
    type: String,
    trim: true,
    default: null,
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  reason: {
    type: String,
    trim: true,
    default: null,
  },
  barcode: {
    type: String,
    trim: true,
    default: null,
  },
  imageUrl: {
    type: String,
    trim: true,
    default: null,
  },
}, { _id: false });


/** Analysis Data Sub-Schema (ML response `data` field) */
const AnalysisDataSchema = new Schema<IAnalysisData>({
  color: {
    type: String,
    required: true,
    trim: true,
  },
  matchedIngredients: {
    type: [MatchedIngredientSchema],
    required: true,
    default: [],
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
  },
  unknownIngredients: {
    type: [String],
    required: true,
    default: [],
  },
}, { _id: false });


// ───────────────────────────────────────────────────────────────
// 4. MAIN PRODUCT SCHEMA — The Big One!
// ───────────────────────────────────────────────────────────────

export interface IProduct extends Document {
  // Identification
  barcode: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;

  // Source
  source: Source;

  // OCR
  extractedText: string | null;

  // Parsed
  structuredIngredients: IStructuredIngredient[];

  // ML Analysis
  analysis: IAnalysisData;

  // Scores (detailed — tumaro scoring engine ni output)
  scores: IScoreBreakdown;
  verdict: IVerdict;

  // Nutrition (from Open Food Facts)
  nutriments: INutriment | null;
  nutriscoreGrade: string | null;
  servingSize: string | null;

  // OFC enrichments
  allergens: string[] | null;
  novaGroup: number | null;
  nutriscoreScore: number | null;

  // Alternatives
  alternatives: IAlternative[];

  // Metadata
  timesScanned: number;
  lastScannedAt: Date;
  createdAt: Date;
  updatedAt: Date;

  // Methods
  toPublicJSON(): Partial<IProduct>;
}

const ProductSchema = new Schema<IProduct>({

  // ── IDENTIFICATION ──────────────────────────────────────

  barcode: {
    type: String,
    trim: true,
    default: null,
    sparse: true,                         // unique but null allow
    index: true,                          // barcode lookup fast
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 300,
    index: true,                          // name search fast
  },
  brand: {
    type: String,
    trim: true,
    default: null,
    index: true,
  },
  category: {
    type: String,
    trim: true,
    default: null,
    index: true,
  },
  imageUrl: {
    type: String,
    trim: true,
    default: null,
  },

  // ── SOURCE ──────────────────────────────────────────────

  source: {
    type: String,
    enum: Object.values(Source),
    required: true,
    index: true,
  },

  // ── OCR DATA ────────────────────────────────────────────

  extractedText: {
    type: String,
    trim: true,
    default: null,
  },

  // ── PARSED INGREDIENTS ─────────────────────────────────

  structuredIngredients: {
    type: [StructuredIngredientSchema],
    required: true,
    default: [],
    validate: [
      {
        validator: (v: IStructuredIngredient[]) => {
          const positions = v.map((i) => i.position);
          const unique = new Set(positions);
          return unique.size === positions.length;
        },
        message: "Duplicate positions found in ingredients",
      },
    ],
  },

  // ── ML ANALYSIS ─────────────────────────────────────────

  analysis: {
    type: AnalysisDataSchema,
    required: true,
  },

  // ── DETAILED SCORES (tumaro scoring engine) ─────────────

  scores: {
    type: ScoreBreakdownSchema,
    required: true,
  },

  verdict: {
    type: VerdictSchema,
    required: true,
  },

  // ── NUTRITION (Open Food Facts) ────────────────────────

  nutriments: {
    type: NutrimentSchema,
    default: null,
  },
  nutriscoreGrade: {
    type: String,
    trim: true,
    default: null,
    enum: ["a", "b", "c", "d", "e", "unknown", null],
  },
  servingSize: {
    type: String,
    trim: true,
    default: null,
  },

  // ── ALTERNATIVES ────────────────────────────────────────

  alternatives: {
    type: [AlternativeSchema],
    default: [],
  },

  // ── METADATA ────────────────────────────────────────────

  timesScanned: {
    type: Number,
    required: true,
    default: 1,
    min: 1,
  },
  lastScannedAt: {
    type: Date,
    required: true,
    default: Date.now,
    index: true,                          // "recently scanned" queries
  },
  // ── Allergens (OFC enriched) ──
  allergens: {
    type: [String],
    default: null,
  },

  // ── NOVA Group (processing level, OFC) ──
  novaGroup: {
    type: Number,
    default: null,
    min: 1,
    max: 4,
  },

  // ── Nutriscore Score (OFC numeric) ──
  nutriscoreScore: {
    type: Number,
    default: null,
    min: 0,
    max: 100,
  },

}, {
  timestamps: true,                       // auto createdAt + updatedAt
  strict: true,
});


// ───────────────────────────────────────────────────────────────
// 5. COMPOUND INDEXES — Query performance
// ───────────────────────────────────────────────────────────────

ProductSchema.index({ barcode: 1, source: 1 });
ProductSchema.index({ brand: 1, category: 1 });
ProductSchema.index({ "scores.overall": -1 });         // top/worst products
ProductSchema.index({ source: 1, lastScannedAt: -1 }); // recent scans by source
ProductSchema.index({ "analysis.matchedIngredients.category": 1 }); // filter by ingredient type
ProductSchema.index({ "structuredIngredients.name": 1 });     // find products with specific ingredient


// ───────────────────────────────────────────────────────────────
// 6. VIRTUALS — Computed fields
// ───────────────────────────────────────────────────────────────

/** Total ingredient count */
ProductSchema.virtual("totalIngredients").get(function () {
  return this.structuredIngredients.length;
});

/** Good ingredient count */
ProductSchema.virtual("goodCount").get(function () {
  return this.analysis.matchedIngredients.filter(
    (i) => i.category === IngredientCategory.GOOD
  ).length;
});

/** Harmful ingredient count */
ProductSchema.virtual("harmfulCount").get(function () {
  return this.analysis.matchedIngredients.filter(
    (i) => i.category === IngredientCategory.HARMFUL
  ).length;
});

/** Unknown ingredient count */
ProductSchema.virtual("unknownCount").get(function () {
  return this.analysis.unknownIngredients.length;
});

/** Has unknown ingredients? */
ProductSchema.virtual("hasUnknowns").get(function () {
  return this.analysis.unknownIngredients.length > 0;
});

/** Is from OCR? (noisy data possible) */
ProductSchema.virtual("isOCR").get(function () {
  return this.source === Source.MANUAL_OCR;
});


// ───────────────────────────────────────────────────────────────
// 7. INSTANCE METHODS
// ───────────────────────────────────────────────────────────────

/**
 * Frontend mate clean JSON — internal fields hide karo
 */
ProductSchema.methods.toPublicJSON = function (): Record<string, unknown> {
  const obj = this.toObject({ virtuals: true });
  // Internal fields remove karo
  delete obj._id;
  delete obj.__v;
  delete obj.createdAt;
  delete obj.updatedAt;
  return obj;
};


// ───────────────────────────────────────────────────────────────
// 8. STATIC METHODS — Common queries
// ───────────────────────────────────────────────────────────────

/**
 * Barcode find — barcode scan mate
 * Agar nahi male → null return karo
 */
ProductSchema.statics.findByBarcode = async function (
  barcode: string
): Promise<IProduct | null> {
  return this.findOne({ barcode: barcode.toUpperCase().trim() });
};

/**
 * Name search — fuzzy match
 */
ProductSchema.statics.searchByName = async function (
  query: string,
  limit: number = 10
): Promise<IProduct[]> {
  const regex = new RegExp(query.trim(), "i");
  return this.find({ name: regex })
    .sort({ timesScanned: -1 })          // popular first
    .limit(limit)
    .lean();
};

/**
 * Brand ni products
 */
ProductSchema.statics.findByBrand = async function (
  brand: string,
  limit: number = 20
): Promise<IProduct[]> {
  const regex = new RegExp(brand.trim(), "i");
  return this.find({ brand: regex })
    .sort({ "scores.overall": -1 })      // best first
    .limit(limit)
    .lean();
};

/**
 * Top products — highest scores
 */
ProductSchema.statics.findTopProducts = async function (
  limit: number = 10,
  category?: string
): Promise<IProduct[]> {
  const filter: Record<string, unknown> = {};
  if (category) filter.category = new RegExp(category, "i");

  return this.find(filter)
    .sort({ "scores.overall": -1 })
    .limit(limit)
    .lean();
};

/**
 * Worst products — lowest scores
 */
ProductSchema.statics.findWorstProducts = async function (
  limit: number = 10,
  category?: string
): Promise<IProduct[]> {
  const filter: Record<string, unknown> = {};
  if (category) filter.category = new RegExp(category, "i");

  return this.find(filter)
    .sort({ "scores.overall": 1 })
    .limit(limit)
    .lean();
};

/**
 * Products containing specific ingredient
 */
ProductSchema.statics.findByIngredient = async function (
  ingredientName: string,
  limit: number = 20
): Promise<IProduct[]> {
  const regex = new RegExp(ingredientName.trim(), "i");
  return this.find({
    "structuredIngredients.name": regex,
  })
    .sort({ timesScanned: -1 })
    .limit(limit)
    .lean();
};

/**
 * Recent scans
 */
ProductSchema.statics.findRecentScans = async function (
  limit: number = 20
): Promise<IProduct[]> {
  return this.find()
    .sort({ lastScannedAt: -1 })
    .limit(limit)
    .lean();
};

/**
 * Stats — dashboard mate

/**
 */
ProductSchema.statics.getStats = async function () {
  const total = await this.countDocuments();
  const ocrCount = await this.countDocuments({ source: Source.MANUAL_OCR });
  const barcodeCount = await this.countDocuments({ source: Source.BARCODE });
  const avgScore = await this.aggregate([
    { $group: { _id: null, avg: { $avg: "$scores.overall" } } },
  ]);

  const categoryBreakdown = await this.aggregate([
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  return {
    total,
    ocrScans: ocrCount,
    barcodeScans: barcodeCount,
    averageScore: avgScore[0]?.avg?.toFixed(1) || 0,
    topCategories: categoryBreakdown,
  };
};

/**
 * Upsert — barcode scan ma
 * Agar same barcode exist kare → update
 * Nahi toh → create
 */
ProductSchema.statics.upsertByBarcode = async function (
  barcode: string,
  data: Partial<IProduct>
): Promise<IProduct> {
  const bc = barcode.toUpperCase().trim();
  const existing = await this.findOne({ barcode: bc });

  if (existing) {
    // Update existing
    Object.assign(existing, data, {
      timesScanned: existing.timesScanned + 1,
      lastScannedAt: new Date(),
    });
    await existing.save();
    return existing;
  } else {
    // Create new
    const product = new this({ barcode: bc, ...data });
    await product.save();
    return product;
  }
};


// ───────────────────────────────────────────────────────────────
// 9. MODEL EXPORT
// ───────────────────────────────────────────────────────────────

export const Product = mongoose.model<IProduct>("Product", ProductSchema) as Model<
  IProduct,
  typeof ProductSchema
>;


// ───────────────────────────────────────────────────────────────
// 10. HELPER — Score → Verdict convert
// ───────────────────────────────────────────────────────────────

export function getVerdictFromScore(score: number): IVerdict {
  if (score >= 75) {
    return {
      label: VerdictLabel.EXCELLENT,
      color: VerdictColor.EXCELLENT,
      emoji: VerdictEmoji.EXCELLENT,
      message: "This product has mostly real, natural ingredients!",
    };
  } else if (score >= 55) {
    return {
      label: VerdictLabel.GOOD,
      color: VerdictColor.GOOD,
      emoji: VerdictEmoji.GOOD,
      message: "Decent product with some minor concerns.",
    };
  } else if (score >= 40) {
    return {
      label: VerdictLabel.MODERATE,
      color: VerdictColor.MODERATE,
      emoji: VerdictEmoji.MODERATE,
      message: "Mixed ingredients — consume in moderation.",
    };
  } else if (score >= 25) {
    return {
      label: VerdictLabel.CAUTION,
      color: VerdictColor.CAUTION,
      emoji: VerdictEmoji.CAUTION,
      message: "Contains harmful additives. Limit consumption.",
    };
  } else {
    return {
      label: VerdictLabel.AVOID,
      color: VerdictColor.AVOID,
      emoji: VerdictEmoji.AVOID,
      message: "Highly processed with harmful ingredients. Best avoided!",
    };
  }
}


// ───────────────────────────────────────────────────────────────
// 11. HELPER — ML Response → Mongoose Document convert
// ───────────────────────────────────────────────────────────────

export interface IMLResponse {
  data: {
    color: string;
    matched_ingredients: IMatchedIngredient[];
    score: number;
    unknown_ingredients: string[];
  };
  extract_text: string;
  status: string;
  "structured ingredients": IStructuredIngredient[];
}

export function mlResponseToProduct(
  mlResponse: IMLResponse,
  overrides: {
    name: string;
    barcode?: string | null;
    brand?: string | null;
    category?: string | null;
    imageUrl?: string | null;
    source: Source;
    scores?: IScoreBreakdown;
    nutriments?: INutriment | null;
    nutriscoreGrade?: string | null;
    servingSize?: string | null;
    alternatives?: IAlternative[];
  }
): Partial<IProduct> {
  const score = overrides.scores?.overall ?? mlResponse.data.score;

  return {
    barcode: overrides.barcode ?? null,
    name: overrides.name,
    brand: overrides.brand ?? null,
    category: overrides.category ?? null,
    imageUrl: overrides.imageUrl ?? null,
    source: overrides.source,

    extractedText: mlResponse.extract_text || null,
    structuredIngredients: mlResponse["structured ingredients"] || [],
    analysis: {
      color: mlResponse.data.color,
      matchedIngredients: mlResponse.data.matched_ingredients,
      score: mlResponse.data.score,
      unknownIngredients: mlResponse.data.unknown_ingredients,
    },

    scores: overrides.scores ?? {
      realness: 0,     // scoring engine fill kare
      goodness: 0,
      harmness: 0,
      overall: mlResponse.data.score,
    },
    verdict: getVerdictFromScore(score),

    nutriments: overrides.nutriments ?? null,
    nutriscoreGrade: overrides.nutriscoreGrade ?? null,
    servingSize: overrides.servingSize ?? null,

    alternatives: overrides.alternatives ?? [],
    timesScanned: 1,
    lastScannedAt: new Date(),
  };
}
