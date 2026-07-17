import { useState } from "react";
import { 
  CheckCircle2, HelpCircle, AlertTriangle, Sparkles, 
  Loader2, Check, Leaf, ShieldAlert, CircleDot, Ban 
} from "lucide-react";

// Category Styles with Background, Text, and Icons
const CAT_CONFIG = {
  good: { 
    bg: "bg-emerald-50", text: "text-emerald-700", ring: "ring-emerald-200", 
    badge: "bg-emerald-100 text-emerald-800", icon: Leaf 
  },
  neutral: { 
    bg: "bg-gray-50", text: "text-gray-600", ring: "ring-gray-200", 
    badge: "bg-gray-100 text-gray-700", icon: CircleDot 
  },
  warning: { 
    bg: "bg-amber-50", text: "text-amber-700", ring: "ring-amber-200", 
    badge: "bg-amber-100 text-amber-800", icon: AlertTriangle 
  },
  harmful: { 
    bg: "bg-red-50", text: "text-red-700", ring: "ring-red-200", 
    badge: "bg-red-100 text-red-800", icon: Ban 
  },
  "risk factor": { 
    bg: "bg-red-50", text: "text-red-700", ring: "ring-red-200", 
    badge: "bg-red-100 text-red-800", icon: ShieldAlert 
  },
};

  const getStyle = (cat) => CAT_CONFIG[cat] || CAT_CONFIG.neutral;

const CAT_ORDER = ["good", "neutral", "warning", "harmful", "risk factor"];

export default function IngredientList({ analysis, onAddAll }) {
  const raw = [...(analysis?.matchedIngredients || analysis?.matched_ingredients || [])];
  const matched = raw.sort((a, b) => CAT_ORDER.indexOf(a.category) - CAT_ORDER.indexOf(b.category));
  const unknown = analysis?.unknownIngredients || analysis?.unknown_ingredients || [];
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
    <div className="space-y-8">
      {/* Matched Ingredients Section */}
      <div>
        <h4 className="mb-4 flex items-center gap-2 text-lg font-semibold text-[#283618]">
          <CheckCircle2 size={20} className="text-[#606c38]" />
          Analyzed Ingredients
        </h4>

        {matched.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center">
            <p className="text-sm text-gray-500">No ingredients were matched in our database.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {matched.map((m, i) => {
              const s = getStyle(m.category);
              const Icon = s.icon;
              return (
                <li 
                  key={i} 
                  className={`rounded-2xl p-4 ring-1 transition-all hover:shadow-sm ${s.bg} ${s.ring}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    {/* Left Side: Icon + Reason */}
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 rounded-lg p-1.5 ${s.badge}`}>
                        <Icon size={14} />
                      </div>
                      <div>
                        <span className="block text-sm font-bold text-[#283618]">
                          {m.ingredient}
                        </span>
                        {m.reason && (
                          <p className={`mt-1 text-xs leading-relaxed ${s.text}`}>
                            {m.reason}
                          </p>
                        )}
                      </div>
                    </div>
                    
                    {/* Right Side: Category Badge */}
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${s.badge}`}>
                      {m.category}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Unknown Ingredients Section */}
      {unknown.length > 0 && (
        <div className="rounded-2xl border border-[#dda15e]/30 bg-[#fefae0]/50 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h4 className="flex items-center gap-2 text-lg font-semibold text-[#283618]">
              <HelpCircle size={20} className="text-[#bc6c25]" />
              Unrecognized ({unknown.length})
            </h4>

            {onAddAll && (
              <button
                type="button"
                onClick={handleAddAll}
                disabled={state === "saving" || state === "done"}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all ${
                  state === "done"
                    ? "bg-[#606c38]"
                    : state === "error"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#bc6c25] hover:bg-[#dda15e]"
                } disabled:cursor-not-allowed disabled:opacity-80`}
              >
                {state === "saving" ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Classifying...
                  </>
                ) : state === "done" ? (
                  <>
                    <Check size={14} /> Added to DB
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

          {/* Unknown Pills */}
          <div className="flex flex-wrap gap-2">
            {unknown.map((u, i) => (
              <span
                key={i}
                className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-[#bc6c25] ring-1 ring-[#dda15e]/40"
              >
                {u}
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2 border-t border-[#dda15e]/20 pt-3 text-xs text-[#606c38]">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-[#bc6c25]" />
            <p>
              These couldn't be matched in our local database. Hit{" "}
              <span className="font-bold">"Add all with AI"</span> — every ingredient
              is classified by AI, saved, and the product is re-analyzed instantly.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
