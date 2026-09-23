// ═══════════════════════════════════════════════════════
// FILE: src/utils/productEdit.ts
// Single source of truth for which product fields users may change.
// Used by direct PATCH and by the update-request review flow.
// ═══════════════════════════════════════════════════════

export const EDITABLE_FIELDS = [
  "name",
  "brand",
  "category",
  "imageUrl",
  "servingSize",
  "allergens",
  "novaGroup",
  "nutriscoreGrade",
  "nutriscoreScore",
  "nutriments",
  "extractedText",
  "barcode",
] as const;

export type EditableField = (typeof EDITABLE_FIELDS)[number];

/** Keep only whitelisted keys. `barcode` empty-string → null (unlink). */
export function pickEditable(body: Record<string, unknown>): Record<string, unknown> {
  const update: Record<string, unknown> = {};
  for (const key of EDITABLE_FIELDS) {
    const v = body[key];
    if (v === undefined) continue;
    if (key === "barcode") {
      update[key] = v ? v : null;
    } else {
      update[key] = v;
    }
  }
  return update;
}
