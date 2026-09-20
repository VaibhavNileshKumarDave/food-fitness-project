import { motion } from "framer-motion";

// Verdict label → fallback colour (Natural Earth semantic palette).
// Uses the CSS custom properties emitted by @theme so the palette stays centralised.
const FALLBACK = {
  Excellent: "var(--color-good)",       // earthy green
  Good:      "var(--color-olive-leaf)", // olive
  Moderate:  "var(--color-warn)",       // warm amber
  Caution:   "var(--color-copperwood)", // burnt orange
  Avoid:     "var(--color-bad)",        // terracotta red
};

function labelFromScore(score) {
  if (score >= 75) return "Excellent";
  if (score >= 55) return "Good";
  if (score >= 40) return "Moderate";
  if (score >= 25) return "Caution";
  return "Avoid";
}

/** Big score number + verdict pill */
export default function ScoreBadge({ score = 0, verdict, className = "" }) {
  const label = verdict?.label || labelFromScore(score);
  const color = verdict?.color || FALLBACK[label];
  const emoji = verdict?.emoji || "";

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      {/* Score Box with 3D Ring Effect */}
      <div
        className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[1.25rem] text-3xl font-extrabold text-white shadow-lg ring-4 ring-white"
        style={{ 
          backgroundColor: color,
          boxShadow: `0 10px 15px -3px ${color}40` // Subtle shadow of the same color
        }}
      >
        {score}
      </div>
      
      {/* Verdict & Message */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          {emoji && <span className="text-xl">{emoji}</span>}
          <span className="text-xl font-bold" style={{ color }}>
            {label}
          </span>
        </div>
        {verdict?.message && (
          <p className="max-w-xs text-sm leading-relaxed text-olive-leaf/70">
            {verdict.message}
          </p>
        )}
      </div>
    </div>
  );
}

/** Horizontal progress bar (0–100) */
export function ScoreBar({ score = 0, verdict }) {
  const label = verdict?.label || labelFromScore(score);
  const color = verdict?.color || FALLBACK[label];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold text-black-forest">Health Score</span>
        <div className="flex items-center gap-2">
          <span 
            className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider" 
            style={{ backgroundColor: `${color}20`, color: color }}
          >
            {label}
          </span>
          <span className="font-extrabold text-black-forest">
            {score} / 100
          </span>
        </div>
      </div>
      
      {/* Track */}
      <div className="relative h-4 w-full overflow-hidden rounded-full bg-cornsilk ring-1 ring-inset ring-vanilla-cream">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: "easeInOut" }}
          className="h-full rounded-full"
          style={{ 
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}80` // Glowing effect at the end of the bar
          }}
        />
      </div>
    </div>
  );
}
