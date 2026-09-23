// ═══════════════════════════════════════════════════════════════
// FILE: src/models/product.ts
// Odoo-style structured ingredient representation
// ═══════════════════════════════════════════════════════════════

import mongoose, { Schema, Document, Model, Types } from "mongoose";


// ===== ENUMS — consistent, no wildcards =====
export enum Source {
  BARCODE = "barcode",
  SEARCH = "search",
  MANUAL_OCR = "manual_ocr",
  MANUAL_TEXT = "manual_text",
}

export enum IngredientCategory {
  GOOD = "good",
  NEUTRAL = "neutral",
  WARNING = "warning",
  HARMFUL = "harmful",
  RISK_FACTOR = "risk factor",
}

export enum VerdictLabel {
  EXCELLENT = "Excellent",
  GOOD = "Good",
  MODERATE = "Moderate",
  CAUTION = "Caution",
  AVOID = "Avoid",
}

export enum VerdictColor {
  EXCELLENT = "#606c38",
  GOOD = "#7a8a4a",
  MODERATE = "#dda15e",
  CAUTION = "#bc6c25",
  AVOID = "#dc3232",
}

export enum VerdictEmoji {
  EXCELLENT = "🟢",
  GOOD = "🟢",
  MODERATE = "🟡",
  CAUTION = "🟠",
  AVOID = "🔴",
}

export enum QuantityUnit {
  PERCENTAGE = "%",
  GRAM = "g",
  MILLIGRAM = "mg",
}


// ===== INTERFACES — strong typing =====
export interface IStructuredIngredient {
  name: string;
  position: number;
  value: number | null;
  unit: QuantityUnit | null;
}

export interface IMatchedIngredient {
  category: IngredientCategory;
  ingredient: string;
  reason: string;
}

export interface IAnalysisData {
  color: string;
  matchedIngredients: IMatchedIngredient[];
  score: number;
  unknownIngredients: string[];
}

export interface IScoreBreakdown {
  realness: number;
  goodness: number;
  harmness: number;
  overall: number;
}

export interface IVerdict {
  label: VerdictLabel;
  color: VerdictColor;
  emoji: VerdictEmoji;
  message: string;
}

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

export interface IAlternative {
  name: string;
  brand?: string;
  score: number;
  reason?: string;
  barcode?: string;
  imageUrl?: string;
}

export interface IProduct extends Document {
  barcode: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;

  source: Source;

  extractedText: string | null;

  structuredIngredients: IStructuredIngredient[];

  analysis: IAnalysisData;

  scores: IScoreBreakdown;
  verdict: IVerdict;

  nutriments: INutriment | null;
  nutriscoreGrade: string | null;
  servingSize: string | null;

  allergens: string[] | null;
  novaGroup: number | null;
  nutriscoreScore: number | null;

  alternatives: IAlternative[];

  timesScanned: number;
  lastScannedAt: Date;

  /** Who added this product (null = legacy / system-scanned, community-owned). */
  createdBy: Types.ObjectId | null;
  /** Who last edited it directly (owner / supervisor / admin). */
  updatedBy: Types.ObjectId | null;

  createdAt: Date;
  updatedAt: Date;

  toPublicJSON(): Partial<IProduct>;
}

// ===== SUB-SCHEMAS =====
const StructuredIngredientSchema = new Schema<IStructuredIngredient>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 1,
      maxlength: 200,
      index: true,
    },
    position: {
      type: Number,
      required: true,
      min: 0,
      index: true, // optional optimization for ordering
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
  },
  { _id: false }
);

const MatchedIngredientSchema = new Schema<IMatchedIngredient>(
  {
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
  },
  { _id: false }
);

const ScoreBreakdownSchema = new Schema<IScoreBreakdown>(
  {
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
  },
  { _id: false }
);

const VerdictSchema = new Schema<IVerdict>(
  {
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
  },
  { _id: false }
);

const NutrimentSchema = new Schema<INutriment>(
  {
    energy_kcal_100g: { type: Number, min: 0 },
    proteins_100g: { type: Number, min: 0 },
    carbohydrates_100g: { type: Number, min: 0 },
    fat_100g: { type: Number, min: 0 },
    saturated_fat_100g: { type: Number, min: 0 },
    sugars_100g: { type: Number, min: 0 },
    sodium_100g: { type: Number, min: 0 },
    fiber_100g: { type: Number, min: 0 },
  },
  { _id: false, strict: false }
);

const AlternativeSchema = new Schema<IAlternative>(
  {
    name: { type: String, required: true, trim: true },
    brand: { type: String, trim: true, default: null },
    score: { type: Number, required: true, min: 0, max: 100 },
    reason: { type: String, trim: true, default: null },
    barcode: { type: String, trim: true, default: null },
    imageUrl: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const AnalysisDataSchema = new Schema<IAnalysisData>(
  {
    color: { type: String, required: true, trim: true },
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
  },
  { _id: false }
);

// ===== MAIN PRODUCT SCHEMA =====
const ProductSchema = new Schema<IProduct>(
  {
    barcode: {
      type: String,
      trim: true,
      default: null,
      sparse: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 300,
      index: true,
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

    source: {
      type: String,
      enum: Object.values(Source),
      required: true,
      index: true,
    },

    extractedText: {
      type: String,
      trim: true,
      default: null,
    },

    structuredIngredients: {
      type: [StructuredIngredientSchema],
      required: true,
      default: [],
    },

    analysis: {
      type: AnalysisDataSchema,
      required: true,
    },

    scores: {
      type: ScoreBreakdownSchema,
      required: true,
    },

    verdict: {
      type: VerdictSchema,
      required: true,
    },

    nutriments: {
      type: NutrimentSchema,
      default: null,
    },
    nutriscoreGrade: {
      type: String,
      trim: true,
      default: null,
      enum: ["a", "b", "c", "d", "e", "unknown", "not-applicable", null],
    },
    servingSize: {
      type: String,
      trim: true,
      default: null,
    },

    alternatives: {
      type: [AlternativeSchema],
      default: [],
    },

    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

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
      index: true,
    },
    allergens: {
      type: [String],
      default: null,
    },
    novaGroup: {
      type: Number,
      default: null,
      min: 1,
      max: 4,
    },
    nutriscoreScore: {
      type: Number,
      default: null,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
    strict: true,
  }
);

// ===== PRE-VALIDATE HOOK: sanitize arrays before schema validation =====
ProductSchema.pre("validate", function (next) {
  if (this.structuredIngredients) {
    this.structuredIngredients = this.structuredIngredients.filter(
      (si) => si.name && typeof si.name === "string" && si.name.trim().length > 0
    );
  }
  if (this.analysis?.matchedIngredients) {
    this.analysis.matchedIngredients = this.analysis.matchedIngredients.filter(
      (mi) => mi.ingredient && typeof mi.ingredient === "string" && mi.ingredient.trim().length > 0
    );
  }
  next();
});

// ===== INDEXES =====
ProductSchema.index({ barcode: 1, source: 1 });
ProductSchema.index({ brand: 1, category: 1 });
ProductSchema.index({ "scores.overall": -1 });
ProductSchema.index({ source: 1, lastScannedAt: -1 });
ProductSchema.index({ name: "text", brand: "text" }, { weights: { name: 10, brand: 5 }, name: "ProductTextIndex" });

// ===== VIRTUALS =====
ProductSchema.virtual("totalIngredients").get(function () {
  return this.structuredIngredients.length;
});

ProductSchema.virtual("goodCount").get(function () {
  return this.analysis.matchedIngredients.filter((i) => i.category === IngredientCategory.GOOD).length;
});

ProductSchema.virtual("harmfulCount").get(function () {
  return this.analysis.matchedIngredients.filter((i) => i.category === IngredientCategory.HARMFUL).length;
});

ProductSchema.virtual("unknownCount").get(function () {
  return this.analysis.unknownIngredients.length;
});

ProductSchema.virtual("hasUnknowns").get(function () {
  return this.analysis.unknownIngredients.length > 0;
});

ProductSchema.virtual("isOCR").get(function () {
  return this.source === Source.MANUAL_OCR;
});

// ===== INSTANCE METHODS =====
ProductSchema.methods.toPublicJSON = function (): Record<string, unknown> {
  const obj = this.toObject({ virtuals: true });
  delete obj._id;
  delete obj.__v;
  delete obj.createdAt;
  delete obj.updatedAt;
  return obj;
};

// ===== STATIC METHODS =====
ProductSchema.statics.findByBarcode = async function (barcode: string): Promise<IProduct | null> {
  return this.findOne({ barcode: barcode.toUpperCase().trim() });
};

ProductSchema.statics.searchByName = async function (query: string, limit: number = 10): Promise<IProduct[]> {
  const regex = new RegExp(query.trim(), "i");
  return this.find({ name: regex }).sort({ timesScanned: -1 }).limit(limit).lean();
};

ProductSchema.statics.findByBrand = async function (brand: string, limit: number = 20): Promise<IProduct[]> {
  const regex = new RegExp(brand.trim(), "i");
  return this.find({ brand: regex }).sort({ "scores.overall": -1 }).limit(limit).lean();
};

ProductSchema.statics.findTopProducts = async function (limit: number = 10, category?: string): Promise<IProduct[]> {
  const filter: Record<string, unknown> = {};
  if (category) filter.category = new RegExp(category, "i");

  return this.find(filter).sort({ "scores.overall": -1 }).limit(limit).lean();
};

ProductSchema.statics.findWorstProducts = async function (limit: number = 10, category?: string): Promise<IProduct[]> {
  const filter: Record<string, unknown> = {};
  if (category) filter.category = new RegExp(category, "i");

  return this.find(filter).sort({ "scores.overall": 1 }).limit(limit).lean();
};

ProductSchema.statics.findByIngredient = async function (ingredientName: string, limit: number = 20): Promise<IProduct[]> {
  const regex = new RegExp(ingredientName.trim(), "i");
  return this.find({ "structuredIngredients.name": regex }).sort({ timesScanned: -1 }).limit(limit).lean();
};

ProductSchema.statics.findRecentScans = async function (limit: number = 20): Promise<IProduct[]> {
  return this.find().sort({ lastScannedAt: -1 }).limit(limit).lean();
};

ProductSchema.statics.getStats = async function () {
  const total = await this.countDocuments();
  const ocrCount = await this.countDocuments({ source: Source.MANUAL_OCR });
  const barcodeCount = await this.countDocuments({ source: Source.BARCODE });
  const avgScore = await this.aggregate([{ $group: { _id: null, avg: { $avg: "$scores.overall" } } }]);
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

ProductSchema.statics.upsertByBarcode = async function (barcode: string, data: Partial<IProduct>): Promise<IProduct> {
  const bc = barcode.toUpperCase().trim();
  const existing = await this.findOne({ barcode: bc });

  if (existing) {
    Object.assign(existing, data, {
      timesScanned: existing.timesScanned + 1,
      lastScannedAt: new Date(),
    });
    await existing.save();
    return existing;
  } else {
    const product = new this({ barcode: bc, ...data });
    await product.save();
    return product;
  }
};

// ===== VERDICT HELPER =====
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
      realness: 0,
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

export const Product = mongoose.model<IProduct>("Product", ProductSchema) as Model<IProduct, typeof ProductSchema>;
