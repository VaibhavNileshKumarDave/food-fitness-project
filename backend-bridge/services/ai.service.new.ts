// ═══════════════════════════════════════════════════════
// FILE: src/services/ai.service.ts
// Auto-classifies unrecognized ingredients with OpenRouter and
// writes them into the ML ingredient database (Dynamic Strict Schema)
// ═══════════════════════════════════════════════════════

import { resolve } from "path";

const API_KEY = process.env.OPENROUTER_API_KEY || "";
const MODEL = process.env.OPENROUTER_MODEL || "tencent/hy3:free";
const SITE_URL = process.env.SITE_URL || "http://localhost:5173";
const SITE_NAME = process.env.SITE_NAME || "NutriVision";

const DB_PATH =
  process.env.INGREDIENTS_DB_PATH ||
  resolve(import.meta.dir, "../../backend-ml/data/ingredients_db.json");

const VALID = ["good", "neutral", "harmful"] as const;
type Category = (typeof VALID)[number];

export interface IngredientEntry {
  category: Category;
  value: number | null;      // For good ingredients (0.0 to 1.0)
  severity: number | null;   // For harmful ingredients (1 to 5)
  is_natural: boolean;       // For Realness score
  reason: string;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n * 100) / 100));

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
  
  // Parse and clamp strictly
  const val = raw?.value !== undefined ? clamp(Number(raw.value), 0, 1) : null;
  const sev = raw?.severity !== undefined ? Math.max(1, Math.min(5, Math.round(Number(raw.severity)))) : null;
  const natural = Boolean(raw?.is_natural);

  // Validation: Good items must have value, Harmful must have severity
  if (cat === "good" && val === null) return null;
  if (cat === "harmful" && sev === null) return null;

  return {
    category: cat,
    value: cat === "good" ? val : null,
    severity: cat === "harmful" ? sev : null,
    is_natural: natural,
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

Rules for each ingredient (JSON object):
- "category": exactly one of "good", "neutral", "harmful"
  (good = beneficial/natural/wholesome; neutral = harmless base like water; harmful = additive/preservative/chemical/sugar to avoid)
- "value": IF "good", a float between 0.1 to 1.0 (how beneficial it is). ELSE null.
- "severity": IF "harmful", an integer between 1 to 5 (1=mild, 5=very dangerous like trans-fat/banned chemicals). ELSE null.
- "is_natural": boolean (true if it comes directly from nature like wheat/milk, false if chemically processed like preservatives/artificial colors)
- "reason": one short sentence (max ~15 words)

Respond with ONLY a JSON object mapping each ingredient name to its classification.
Format example: {"sugar":{"category":"harmful","value":null,"severity":3,"is_natural":true,"reason":"High sugar content is bad for health."}, "milk powder":{"category":"good","value":0.8,"severity":null,"is_natural":true,"reason":"Good source of protein."}}`;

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
