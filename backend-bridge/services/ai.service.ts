// ═══════════════════════════════════════════════════════
// FILE: src/services/ai.service.ts
// Auto-classifies unrecognized ingredients (OLD SCHEMA: penalty/bonus)
// ═══════════════════════════════════════════════════════

import { resolve } from "path";

const API_KEY = process.env.OPENROUTER_API_KEY || "";
const MODEL = process.env.OPENROUTER_MODEL || "tencent/hy3:free";
const SITE_URL = process.env.SITE_URL || "http://localhost:5173";
const SITE_NAME = process.env.SITE_NAME || "NutriVision";

const DB_PATH =
  process.env.INGREDIENTS_DB_PATH ||
  resolve(import.meta.dir, "../../backend-ml/data/ingredients_db.json");

const VALID = ["good", "neutral", "warning", "harmful"] as const;
type Category = (typeof VALID)[number];

export interface IngredientEntry {
  category: Category;
  penalty: number;
  bonus: number;
  reason: string;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));

function extractJson(text: string): any {
  if (!text) return {};
  let t = text.trim();
  t = t.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  const first = t.search(/[[{]/);
  const last = Math.max(t.lastIndexOf("]"), t.lastIndexOf("}"));
  if (first !== -1 && last !== -1 && last > first) {
    t = t.slice(first, last + 1);
  }
  try {
    return JSON.parse(t);
  } catch {
    return {};
  }
}

function normalizeEntry(raw: any, originalName: string): IngredientEntry | null {
  const cat = String(raw?.category || "").toLowerCase() as Category;
  if (!VALID.includes(cat)) return null;
  
  // Ensure penalty is 0-25 and bonus is 0-12 strictly
  const penalty = clamp(Number(raw?.penalty) || 0, 0, 25);
  const bonus = clamp(Number(raw?.bonus) || 0, 0, 12);

  // Logical check: Good items shouldn't have penalty, Harmful shouldn't have bonus
  if (cat === "good" && penalty > 0) return null;
  if ((cat === "harmful" || cat === "warning") && bonus > 0) return null;

  return {
    category: cat,
    penalty: penalty,
    bonus: bonus,
    reason: String(raw?.reason || `AI-classified as ${cat}.`).trim(),
  };
}

export async function classifyIngredients(names: string[]): Promise<Record<string, IngredientEntry>> {
  const cleaned = Array.from(
    new Set(names.map((n) => (n || "").trim().toLowerCase()).filter((n) => n.length > 0))
  );
  if (cleaned.length === 0 || !API_KEY) return {};

  const prompt = `You are a STRICT food-science classifier for a health-scoring app.
Classify EACH of these food ingredients:
 ${cleaned.map((n, i) => `${i + 1}. ${n}`).join("\n")}

Rules for each ingredient:
- category: exactly one of "good", "neutral", "warning", "harmful"
  (good = beneficial/natural/wholesome; neutral = harmless processed staple;
   warning = mildly processed/additive to limit; harmful = additive/preservative/chemical to avoid)
- penalty: integer 0-25 (how much it lowers the health score; MUST be 0 if good/neutral)
- bonus: integer 0-12 (how much it raises the score; MUST be 0 if warning/harmful)
- reason: one short sentence (max ~15 words)

Respond with ONLY a JSON object mapping each ingredient name (lowercase) to its classification.
Format: {"ingredient name":{"category":"...","penalty":0,"bonus":0,"reason":"..."}, ...}`;

  let content = "";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "HTTP-Referer": SITE_URL,
        "X-OpenRouter-Title": SITE_NAME,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: MODEL, messages: [{ role: "user", content: prompt }] }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    content = data?.choices?.[0]?.message?.content || "";
  } catch (err) {
    console.error("[ai] request failed:", (err as Error).message);
    return {};
  }

  const parsed = extractJson(content);
  const out: Record<string, IngredientEntry> = {};
  for (const key of Object.keys(parsed || {})) {
    const entry = normalizeEntry(parsed[key], key);
    if (entry) out[key.trim().toLowerCase()] = entry;
  }
  return out;
}

async function loadDB(): Promise<Record<string, IngredientEntry>> {
  const file = Bun.file(DB_PATH);
  if (!(await file.exists())) return {};
  try {
    return await file.json();
  } catch {
    return {};
  }
}

async function saveDB(db: Record<string, IngredientEntry>): Promise<void> {
  await Bun.write(DB_PATH, JSON.stringify(db, null, 2));
}

export async function classifyAndSaveMany(names: string[]): Promise<Record<string, IngredientEntry>> {
  const entries = await classifyIngredients(names);
  if (Object.keys(entries).length === 0) return {};

  const db = await loadDB();
  for (const [name, entry] of Object.entries(entries)) {
    db[name] = entry;
  }
  await saveDB(db);
  return entries;
}
