import { motion } from "framer-motion";

// Verdict label → fallback hex (matches backend VerdictColor enum)
const FALLBACK = {
  Excellent: "#606c38",
  Good: "#7a8a4a",
  Moderate: "#dda15e",
  Caution: "#bc6c25",
  Avoid: "#dc3232",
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
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white shadow-md"
        style={{ backgroundColor: color }}
      >
        {score}
      </div>
      <div>
        <div className="flex items-center gap-1.5 text-lg font-semibold" style={{ color }}>
          <span>{emoji}</span>
          <span>{label}</span>
        </div>
        {verdict?.message && (
          <p className="max-w-xs text-sm text-gray-500">{verdict.message}</p>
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
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="font-medium text-black-forest">Health Score</span>
        <span className="font-bold" style={{ color }}>
          {score} / 100
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-vanilla-cream">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="h-3 rounded-full"
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}
