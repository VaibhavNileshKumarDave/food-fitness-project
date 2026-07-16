import { useState } from "react";
import { CheckCircle2, HelpCircle, AlertTriangle, Sparkles, Loader2, Check } from "lucide-react";

const CAT_STYLE = {
  good: { bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-200" },
  neutral: { bg: "bg-gray-50", text: "text-gray-600", ring: "ring-gray-200" },
  warning: { bg: "bg-amber-50", text: "text-amber-700", ring: "ring-amber-200" },
  harmful: { bg: "bg-red-50", text: "text-red-700", ring: "ring-red-200" },
  "risk factor": { bg: "bg-red-50", text: "text-red-700", ring: "ring-red-200" },
};

const categoryStyle = (cat) => CAT_STYLE[cat] || CAT_STYLE.neutral;

/**
 * Shows ML analysis: matched ingredients (by category) + unknowns.
 * When `onAddAll(names)` is provided, ALL unrecognized items are sent to the
 * AI in one go, classified, saved, and the product is re-analyzed.
 */
export default function IngredientList({ analysis, onAddAll }) {
  const matched = analysis?.matchedIngredients || [];
  const unknown = analysis?.unknownIngredients || [];
  const [state, setState] = useState("idle"); // idle | saving | done | error

  const handleAddAll = async () => {
    if (!onAddAll || unknown.length === 0) return;
    setState("saving");
    try {
      await onAddAll(unknown);
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Matched */}
      <div>
        <h4 className="mb-3 flex items-center gap-2 text-black-forest">
          <CheckCircle2 size={18} className="text-olive-leaf" />
          Analyzed Ingredients
        </h4>

        {matched.length === 0 ? (
          <p className="text-sm text-gray-500">No ingredients were matched.</p>
        ) : (
          <ul className="space-y-2">
            {matched.map((m, i) => {
              const s = categoryStyle(m.category);
              return (
                <li key={i} className={`rounded-2xl p-3 ring-1 ${s.bg} ${s.ring}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className={`text-sm font-semibold capitalize ${s.text}`}>
                      {m.category}
                    </span>
                    <span className="truncate text-sm font-medium text-black-forest">
                      {m.ingredient}
                    </span>
                  </div>
                  {m.reason && (
                    <p className="mt-1 text-xs text-gray-500">{m.reason}</p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Unknown */}
      {unknown.length > 0 && (
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="flex items-center gap-2 text-black-forest">
              <HelpCircle size={18} className="text-copperwood" />
              Unrecognized ({unknown.length})
            </h4>

            {onAddAll && (
              <button
                type="button"
                onClick={handleAddAll}
                disabled={state === "saving" || state === "done"}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
                  state === "done"
                    ? "bg-emerald-600"
                    : state === "error"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-olive-leaf hover:opacity-90"
                } disabled:opacity-70`}
              >
                {state === "saving" ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Classifying…
                  </>
                ) : state === "done" ? (
                  <>
                    <Check size={14} /> Added
                  </>
                ) : state === "error" ? (
                  <>Retry</>
                ) : (
                  <>
                    <Sparkles size={14} /> Add all with AI
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {unknown.map((u, i) => (
              <span
                key={i}
                className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-700 ring-1 ring-amber-200"
              >
                {u}
              </span>
            ))}
          </div>

          <p className="mt-2 flex items-start gap-1.5 text-xs text-gray-500">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            These couldn't be matched. Hit "Add all with AI" — every ingredient
            is classified at once and the product is re-analyzed instantly.
          </p>
        </div>
      )}
    </div>
  );
}
