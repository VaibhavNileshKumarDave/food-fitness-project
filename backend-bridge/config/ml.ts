// ═══════════════════════════════════════════════════════
// FILE: src/config/ml.ts
// Single source of truth for the Python ML service URL.
//
// Why this exists:
//   The bridge and the ML service run as two separate Render web
//   services, so the old `http://localhost:5001` default made every
//   OCR / recommendation call fail with ECONNREFUSED in production.
//
// Resolution order:
//   1. ML_URL env var (explicit override — wins everywhere)
//   2. Deployed ML URL when running on Render / in production
//   3. http://localhost:5001 for local development
// ═══════════════════════════════════════════════════════

const PRODUCTION_ML_URL = "https://food-fitness-project-1.onrender.com";

const isProduction =
  process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);

export const ML_URL = (
  process.env.ML_URL || (isProduction ? PRODUCTION_ML_URL : "http://localhost:5001")
).replace(/\/+$/, "");

/**
 * fetch() against the ML service with a timeout.
 * Render's free instances spin down, so cold starts can take a while —
 * the default timeout is deliberately generous (60s).
 */
export function mlFetch(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<Response> {
  const { timeoutMs = 60_000, ...rest } = init;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(`${ML_URL}${path}`, { ...rest, signal: controller.signal }).finally(() =>
    clearTimeout(timeout)
  );
}
