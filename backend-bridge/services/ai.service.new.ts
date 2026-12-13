// ═══════════════════════════════════════════════════════
// FILE: src/services/ai.service.ts
// Auto-classifies unrecognized ingredients with OpenRouter and
// writes them into the ML ingredient database (ML Schema: bonus/penalty)
// ═══════════════════════════════════════════════════════

import { resolve } from "path";
import { mlFetch } from "../config/ml";

const API_KEY = process.env.OPENROUTER_API_KEY || "";
// OpenRouter retires free models without notice (the old default returned a
// hard 404). Try the configured model first, then a few known-good fallbacks.
const MODEL_CANDIDATES = Array.from(
  new Set(
    [
      process.env.OPENROUTER_MODEL,
      "nvidia/nemotron-3.5-lightning:free",
      "nvidia/nemotron-3-ultra-550b-a55b:free",
      "meta/muse-ember-1.1:free",
      "openrouter/free",
    ].filter((m): m is string => Boolean(m && m.trim()))
  )
);
const SITE_URL = process.env.SITE_URL || "http://localhost:5173";
const SITE_NAME = process.env.SITE_NAME || "NutriVision";

const DB_PATH =
  process.env.INGREDIENTS_DB_PATH ||
  resolve(import.meta.dir, "../../backend-ml/data/ingredients_db.json");

const VALID = ["good", "neutral", "harmful", "warning"] as const;
type Category = (typeof VALID)[number];

export interface IngredientEntry {
  category: Category;
  bonus?: number;         // For good ingredients (points added to score, 0-20)
  penalty?: number;       // For harmful/neutral/warning (points deducted, 0-20)
  reason: string;
  _meta?: {
    addedBy?: string;
    addedByName?: string;
    addedAt?: string;
    source?: string;
  };
}

export interface IngredientActor {
  id: string;
  name: string;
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
  let bonus = raw?.bonus !== undefined ? clamp(Number(raw.bonus), 0, 20) : null;
  let penalty = raw?.penalty !== undefined ? clamp(Number(raw.penalty), 0, 20) : null;

  // Validation: Good items must have bonus, others must have penalty
  if (cat === "good" && bonus === null) return null;
  if (cat !== "good" && penalty === null) return null;

  return {
    category: cat,
    bonus: cat === "good" ? bonus ?? undefined : undefined,
    penalty: cat !== "good" ? penalty ?? undefined : undefined,
    reason: String(raw?.reason || `AI-classified as ${cat}.`).trim(),
  };
}

async function requestClassification(model: string, prompt: string): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 40_000);
  try {
    const payload: Record<string, unknown> = {
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1200,
      temperature: 0.1,
    };
    // Many current free models are "reasoning" models. Left alone they spend
    // the entire token budget thinking and return content: null. Disable
    // reasoning for the families where that is supported.
    if (/nemotron|muse-ember|flint\/latest|flint-v1/i.test(model)) {
      payload.reasoning = { enabled: false };
    }

    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "HTTP-Referer": SITE_URL,
        "X-Title": SITE_NAME,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error(`[ai] ${model} -> HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return null;
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = data?.choices?.[0]?.message?.content || "";
    return content.trim() ? content : null;
  } catch (err) {
    console.error(`[ai] ${model} request failed:`, (err as Error).message);
    return null;
  } finally {
    clearTimeout(timeout);
  }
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
- "category": exactly one of "good", "neutral", "harmful", "warning"
  (good = beneficial/natural/wholesome; neutral = harmless base like water; harmful = additive/preservative/chemical/sugar to avoid; warning = potential concern)
- "bonus": IF "good", an integer between 1 to 20 (how beneficial it is). ELSE null.
- "penalty": IF "neutral", "harmful", or "warning", an integer between 1 to 20 (how much it reduces health score). ELSE null.
- "reason": one short sentence (max ~15 words)

Respond with ONLY a JSON object mapping each ingredient name to its classification.
Format example: {"sugar":{"category":"harmful","bonus":null,"penalty":10,"reason":"High sugar content is bad for health."}, "milk":{"category":"good","bonus":5,"penalty":null,"reason":"Good source of protein and calcium."}}`;

  for (const model of MODEL_CANDIDATES) {
    const content = await requestClassification(model, prompt);
    if (!content) continue;

    const parsed = extractJson(content);
    const out: Record<string, IngredientEntry> = {};
    for (const key of Object.keys(parsed || {})) {
      const entry = normalizeEntry(parsed[key], key);
      if (entry) out[key.trim().toLowerCase()] = entry;
    }
    if (Object.keys(out).length > 0) return out;
    console.error(`[ai] ${model} returned no usable classifications; trying next model`);
  }

  return {};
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

/**
 * Teach the ML service about the freshly classified ingredients.
 * The bridge and ML run on separate Render services (separate filesystems),
 * so writing the JSON locally is not enough — the entries must be POSTed
 * to the ML API or they never affect scoring.
 */
async function pushToML(entries: Record<string, IngredientEntry>): Promise<number> {
  let saved = 0;
  await Promise.all(
    Object.entries(entries).map(async ([name, entry]) => {
      try {
        const res = await mlFetch("/api/add-ingredient", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            category: entry.category,
            bonus: entry.bonus ?? 0,
            penalty: entry.penalty ?? 0,
            reason: entry.reason,
          }),
          timeoutMs: 30_000,
        });
        if (res.ok) saved++;
        else console.error(`[ai] ML rejected "${name}": HTTP ${res.status}`);
      } catch (err) {
        console.error(`[ai] failed to push "${name}" to ML:`, (err as Error).message);
      }
    })
  );
  return saved;
}

export async function classifyAndSaveMany(
  names: string[],
  actor?: IngredientActor
): Promise<Record<string, IngredientEntry>> {
  const entries = await classifyIngredients(names);
  if (Object.keys(entries).length === 0) return {};

  // Keep a local copy for the bridge's ingredient-management UI (dev + audit).
  try {
    const db = await loadDB();
    const addedAt = new Date().toISOString();
    for (const [name, entry] of Object.entries(entries)) {
      db[name] = actor
        ? {
            ...entry,
            _meta: {
              addedBy: actor.id,
              addedByName: actor.name,
              addedAt,
              source: "ai",
            },
          }
        : entry;
    }
    await saveDB(db);
  } catch (err) {
    console.error("[ai] local ingredient DB write failed:", (err as Error).message);
  }

  // The important part: make the classifications live on the ML service.
  const pushed = await pushToML(entries);
  if (pushed < Object.keys(entries).length) {
    console.error(
      `[ai] only ${pushed}/${Object.keys(entries).length} ingredients reached the ML service`
    );
  }

  return entries;
}