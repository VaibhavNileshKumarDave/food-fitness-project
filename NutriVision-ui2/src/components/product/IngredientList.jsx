import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { 
  CheckCircle2, HelpCircle, AlertTriangle, Sparkles, 
  Loader2, Check, Leaf, ShieldAlert, CircleDot, Ban, LogIn
} from "lucide-react";
import { ContextMenuPortal } from "../ui/ContextMenu";
import { useContextMenu, createIngredientMenuItems } from "../../hooks/useContextMenu.jsx";

// Category Styles
const CAT_CONFIG = {
  good: {
    bg: "bg-good/10", text: "text-good", ring: "ring-good/25",
    badge: "bg-good/15 text-good", icon: Leaf
  },
  neutral: {
    bg: "bg-subtle", text: "text-muted", ring: "ring-line",
    badge: "bg-vanilla-cream text-neutral", icon: CircleDot
  },
  warning: {
    bg: "bg-warn/10", text: "text-warn", ring: "ring-warn/25",
    badge: "bg-warn/15 text-warn", icon: AlertTriangle
  },
  harmful: {
    bg: "bg-bad/10", text: "text-bad", ring: "ring-bad/25",
    badge: "bg-bad/15 text-bad", icon: Ban
  },
  "risk factor": {
    bg: "bg-bad/10", text: "text-bad", ring: "ring-bad/25",
    badge: "bg-bad/15 text-bad", icon: ShieldAlert
  },
};

const getStyle = (cat) => CAT_CONFIG[cat] || CAT_CONFIG.neutral;
const CAT_ORDER = ["good", "neutral", "warning", "harmful", "risk factor"];

/** @typedef {Object} IngredientItemProps
 * @property {string} ingredient
 * @property {string} category
 * @property {string} [reason]
 * @property {number} index
 * @property {(e: React.MouseEvent | React.TouchEvent, ingredient: string) => void} [onContextMenu]
 */

const IngredientItem = ({ ingredient, category, reason, index, onContextMenu }) => {
  const s = getStyle(category);
  const Icon = s.icon;
  const itemRef = useRef(null);
  const touchTimerRef = useRef(null);

  const handleTouchStart = (e) => {
    touchTimerRef.current = setTimeout(() => {
      onContextMenu?.(e, ingredient);
    }, 500); // Long press: 500ms
  };

  const handleTouchEnd = () => {
    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);
  };

  const handleContextMenu = (e) => {
    onContextMenu?.(e, ingredient);
  };

  return (
    <li
      ref={itemRef}
      key={index}
      onContextMenu={handleContextMenu}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchMove={handleTouchEnd}
      className={`rounded-2xl p-4 ring-1 transition-all hover:shadow-sm ${s.bg} ${s.ring}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 rounded-lg p-1.5 ${s.badge}`}>
            <Icon size={14} />
          </div>
          <div>
            <span className="block text-sm font-bold text-black-forest">{ingredient}</span>
            {reason && (
              <p className={`mt-1 text-xs leading-relaxed ${s.text}`}>{reason}</p>
            )}
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${s.badge}`}>
          {category}
        </span>
      </div>
    </li>
  );
};

export default function IngredientList({ analysis, onAddAll, productId, onRaiseComplaint }) {
  const raw = [...(analysis?.matchedIngredients || analysis?.matched_ingredients || [])];
  const matched = raw.sort((a, b) => CAT_ORDER.indexOf(a.category) - CAT_ORDER.indexOf(b.category));
  const unknown = analysis?.unknownIngredients || analysis?.unknown_ingredients || [];
  const [state, setState] = useState("idle");
  const [authMsg, setAuthMsg] = useState("");

  const { contextMenu, openContextMenu, closeContextMenu } = useContextMenu();

  const handleAddAll = async () => {
    if (!onAddAll || unknown.length === 0) return;
    setAuthMsg("");
    setState("saving");
    try {
      await onAddAll(unknown);
      setState("done");
    } catch (err) {
      if (err?.code === "AUTH_REQUIRED") {
        setAuthMsg(err.message || "You need to login to use AI classification.");
        setState("auth");
      } else if (err?.code === "PERMISSION_DENIED") {
        setAuthMsg(
          err.message || "Your account doesn't have permission to add ingredients."
        );
        setState("denied");
      } else {
        setState("error");
      }
    }
  };

  const handleIngredientContextMenu = (e, ingredient) => {
    const items = createIngredientMenuItems(ingredient, productId, onRaiseComplaint);
    openContextMenu(e, items);
  };

  return (
    <div className="space-y-8">
      {/* Matched Ingredients Section */}
      <div>
        <h4 className="mb-4 flex items-center gap-2 text-lg font-semibold text-black-forest">
          <CheckCircle2 size={20} className="text-olive-leaf" />
          Analyzed Ingredients
        </h4>

        {matched.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line p-6 text-center">
            <p className="text-sm text-faint">No ingredients were matched in our database.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {matched.map((m, i) => (
              <IngredientItem
                key={i}
                ingredient={m.ingredient}
                category={m.category}
                reason={m.reason}
                index={i}
                onContextMenu={handleIngredientContextMenu}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Unknown Ingredients Section */}
      {unknown.length > 0 && (
        <div className="rounded-2xl border border-sunlit-clay/30 bg-cornsilk/50 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h4 className="flex items-center gap-2 text-lg font-semibold text-black-forest">
              <HelpCircle size={20} className="text-copperwood" />
              Unrecognized ({unknown.length})
            </h4>

            {onAddAll &&
              (state === "auth" ? (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-olive-leaf px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:bg-black-forest"
                >
                  <LogIn size={14} /> Login to add
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleAddAll}
                  disabled={state === "saving" || state === "done"}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all ${
                    state === "done"
                      ? "bg-olive-leaf"
                      : state === "error"
                      ? "bg-bad hover:bg-bad/90"
                      : "bg-copperwood hover:bg-sunlit-clay"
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
              ))}
          </div>

          {/* Unknown Pills - also support context menu for "missing ingredient" reports */}
          <div className="flex flex-wrap gap-2">
            {unknown.map((u, i) => (
              <span
                key={i}
                onContextMenu={(e) => handleIngredientContextMenu(e, u)}
                onTouchStart={(e) => {
                  const timer = setTimeout(() => handleIngredientContextMenu(e, u), 500);
                  e.currentTarget.dataset.touchTimer = timer.toString();
                }}
                onTouchEnd={(e) => {
                  const timer = e.currentTarget.dataset.touchTimer;
                  if (timer) clearTimeout(parseInt(timer));
                }}
                className="rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-copperwood ring-1 ring-sunlit-clay/40 cursor-pointer hover:bg-sunlit-clay/10 transition-colors"
              >
                {u}
              </span>
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2 border-t border-sunlit-clay/20 pt-3 text-xs text-olive-leaf">
            <AlertTriangle size={14} className="mt-0.5 shrink-0 text-copperwood" />
            <p>
              These couldn't be matched in our local database. Hit{" "}
              <span className="font-bold">"Add all with AI"</span> — every ingredient
              is classified by AI, saved, and the product is re-analyzed instantly.
            </p>
          </div>

          {state === "auth" && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-bad/10 p-3 text-bad ring-1 ring-bad/25">
              <ShieldAlert size={16} className="mt-0.5 shrink-0 text-bad" />
              <p className="text-sm font-medium leading-relaxed">
                {authMsg}{" "}
                <Link to="/login" className="font-bold text-copperwood underline hover:text-sunlit-clay">
                  Login
                </Link>{" "}
                and try again — your name is recorded on every change.
              </p>
            </div>
          )}

          {state === "denied" && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-bad/10 p-3 text-bad ring-1 ring-bad/25">
              <ShieldAlert size={16} className="mt-0.5 shrink-0 text-bad" />
              <p className="text-sm font-medium leading-relaxed">{authMsg}</p>
            </div>
          )}

          {state === "error" && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-bad/10 p-3 text-bad ring-1 ring-bad/25">
              <AlertTriangle size={16} className="mt-0.5 shrink-0 text-bad" />
              <p className="text-sm font-medium leading-relaxed">
                AI couldn't classify these right now — press{" "}
                <span className="font-bold">Retry</span> or try again later.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Context Menu Portal */}
      <ContextMenuPortal
        visible={contextMenu.visible}
        x={contextMenu.x}
        y={contextMenu.y}
        items={contextMenu.items}
        onClose={closeContextMenu}
      />
    </div>
  );
}