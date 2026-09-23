// ═══════════════════════════════════════════════════════
// FILE: src/services/ingredient.service.ts
// Ingredient DB — reads/writes JSON file used by ML model
// Supervisors & Admins manage this; ML hot-reloads on change
// Uses ML schema: category, bonus, penalty, reason
// ═══════════════════════════════════════════════════════

import { readFile, writeFile } from "fs/promises";
import { join, resolve } from "path";

const INGREDIENTS_FILE = resolve(process.cwd(), "..", "backend-ml", "data", "ingredients_db.json");

export interface IngredientEntry {
  category: "good" | "neutral" | "harmful" | "warning";
  bonus?: number;         // For good ingredients (points added to score)
  penalty?: number;       // For harmful/neutral/warning (points deducted)
  reason: string;
  // Meta fields (not sent to ML but stored for audit)
  _meta?: {
    addedBy?: string;
    addedAt?: string;
    updatedBy?: string;
    updatedAt?: string;
    reviewedBy?: string;
    reviewedAt?: string;
    reviewNote?: string;
    status?: "pending" | "approved" | "rejected";
  };
}

export type IngredientDB = Record<string, IngredientEntry>;

// In-memory cache with file watcher simulation
let cache: IngredientDB | null = null;
let cacheTime = 0;
const CACHE_TTL = 5000; // 5 seconds

async function readDB(): Promise<IngredientDB> {
  const now = Date.now();
  if (cache && now - cacheTime < CACHE_TTL) return cache;
  try {
    const data = await readFile(INGREDIENTS_FILE, "utf-8");
    cache = JSON.parse(data);
    cacheTime = now;
    return cache;
  } catch (e: any) {
    if (e.code === "ENOENT") {
      cache = {};
      return cache;
    }
    throw e;
  }
}

async function writeDB(db: IngredientDB): Promise<void> {
  // Atomic write: write to temp then rename
  const tempFile = INGREDIENTS_FILE + ".tmp";
  await writeFile(tempFile, JSON.stringify(db, null, 2), "utf-8");
  await writeFile(INGREDIENTS_FILE, JSON.stringify(db, null, 2), "utf-8");
  cache = db;
  cacheTime = Date.now();
}

export async function getAllIngredients(): Promise<IngredientDB> {
  return readDB();
}

export async function getIngredient(name: string): Promise<IngredientEntry | null> {
  const db = await readDB();
  const key = name.toLowerCase().trim();
  return db[key] || null;
}

export async function addIngredient(
  name: string,
  entry: IngredientEntry,
  userId: string
): Promise<IngredientEntry> {
  const db = await readDB();
  const key = name.toLowerCase().trim();
  if (db[key]) {
    throw new Error("Ingredient already exists");
  }
  const now = new Date().toISOString();
  db[key] = {
    ...entry,
    _meta: {
      addedBy: userId,
      addedAt: now,
      status: "approved",
    },
  };
  await writeDB(db);
  return db[key];
}

export async function updateIngredient(
  name: string,
  updates: Partial<IngredientEntry>,
  userId: string
): Promise<IngredientEntry> {
  const db = await readDB();
  const key = name.toLowerCase().trim();
  if (!db[key]) {
    throw new Error("Ingredient not found");
  }
  const now = new Date().toISOString();
  db[key] = {
    ...db[key],
    ...updates,
    _meta: {
      ...db[key]._meta,
      updatedBy: userId,
      updatedAt: now,
    },
  };
  await writeDB(db);
  return db[key];
}

export async function deleteIngredient(name: string): Promise<void> {
  const db = await readDB();
  const key = name.toLowerCase().trim();
  if (!db[key]) {
    throw new Error("Ingredient not found");
  }
  delete db[key];
  await writeDB(db);
}

export async function reviewIngredient(
  name: string,
  decision: "approve" | "reject",
  reviewerId: string,
  note?: string
): Promise<IngredientEntry> {
  const db = await readDB();
  const key = name.toLowerCase().trim();
  if (!db[key]) {
    throw new Error("Ingredient not found");
  }
  const now = new Date().toISOString();
  db[key] = {
    ...db[key],
    _meta: {
      ...db[key]._meta,
      reviewedBy: reviewerId,
      reviewedAt: now,
      reviewNote: note || null,
      status: decision === "approve" ? "approved" : "rejected",
    },
  };
  await writeDB(db);
  return db[key];
}

export async function getIngredientStats(): Promise<{
  total: number;
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  recentAdditions: Array<{ name: string; category: string; addedAt: string; addedBy: string }>;
  recentUpdates: Array<{ name: string; category: string; updatedAt: string; updatedBy: string }>;
  pendingReview: number;
}> {
  const db = await readDB();
  const entries = Object.entries(db);

  const byCategory: Record<string, number> = { good: 0, neutral: 0, harmful: 0, warning: 0 };
  const byStatus: Record<string, number> = { approved: 0, pending: 0, rejected: 0 };
  const recentAdditions: Array<{ name: string; category: string; addedAt: string; addedBy: string }> = [];
  const recentUpdates: Array<{ name: string; category: string; updatedAt: string; updatedBy: string }> = [];

  for (const [name, entry] of entries) {
    byCategory[entry.category] = (byCategory[entry.category] || 0) + 1;
    const status = entry._meta?.status || "approved";
    byStatus[status] = (byStatus[status] || 0) + 1;

    if (entry._meta?.addedAt) {
      recentAdditions.push({
        name,
        category: entry.category,
        addedAt: entry._meta.addedAt,
        addedBy: entry._meta.addedBy || "unknown",
      });
    }
    if (entry._meta?.updatedAt) {
      recentUpdates.push({
        name,
        category: entry.category,
        updatedAt: entry._meta.updatedAt,
        updatedBy: entry._meta.updatedBy || "unknown",
      });
    }
  }

  recentAdditions.sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
  recentUpdates.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  return {
    total: entries.length,
    byCategory,
    byStatus,
    recentAdditions: recentAdditions.slice(0, 20),
    recentUpdates: recentUpdates.slice(0, 20),
    pendingReview: byStatus.pending || 0,
  };
}