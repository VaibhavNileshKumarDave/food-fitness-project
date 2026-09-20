import { Star, Sparkles, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const scoreColor = (score) => {
  if (score >= 80) return "bg-good";
  if (score >= 50) return "bg-warn";
  return "bg-bad";
};

const scoreTextColor = (score) => {
  if (score >= 80) return "text-good";
  if (score >= 50) return "text-warn";
  return "text-bad";
};

const scoreBgColor = (score) => {
  if (score >= 80) return "bg-good/15";
  if (score >= 50) return "bg-warn/15";
  return "bg-bad/15";
};

const HeroCard = ({ product, currentSlide }) => {
  const Icon = product.icon;

  // Stable card dimensions to prevent layout shift during transitions
  const cardStyle = {
    width: "100%",
    maxWidth: "380px",
    minHeight: "520px",
  };

  return (
    <div className="relative flex justify-center" style={{ width: "100%" }}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={product.id}
          layout
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
          className="relative w-full max-w-sm rounded-[32px] bg-white p-6 m-6 shadow-xl border border-white/60"
          style={cardStyle}
        >
          {/* Background gradient overlay that transitions smoothly */}
          <motion.div
            layoutId="card-bg"
            className={`absolute inset-0 rounded-[32px] bg-gradient-to-br ${product.color} opacity-50 transition-all duration-500 ease-out`}
            initial={false}
            animate={{ opacity: 0.5 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />

          {/* Icon Area - Fixed height to prevent layout shift */}
          <motion.div
            className="relative flex h-44 items-center justify-center overflow-hidden rounded-[24px]"
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {/* Glow effect */}
            <motion.div
              className="absolute h-32 w-32 rounded-full bg-white/20 blur-2xl"
              animate={{ scale: [1, 1.15, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Icon circle - subtle floating animation instead of rotation */}
            <motion.div
              className={`relative z-10 flex h-28 w-28 items-center justify-center rounded-3xl ${product.iconBg} shadow-lg`}
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <motion.div
                className="absolute inset-0 rounded-3xl bg-white/10 blur-sm"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
              <Icon size={64} className={product.iconColor} strokeWidth={1.5} />
            </motion.div>

            {/* Floating sparkles - subtle */}
            <motion.div
              className="absolute top-4 right-6"
              animate={{ opacity: [0.4, 1, 0.4], rotate: [0, 180, 360] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <Sparkles size={20} className="text-yellow/60" />
            </motion.div>
            <motion.div
              className="absolute bottom-6 left-8"
              animate={{ opacity: [0.3, 0.8, 0.3], scale: [0.8, 1.2, 0.8] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            >
              <Sparkles size={14} className="text-yellow/40" />
            </motion.div>
          </motion.div>

          {/* Product Details */}
          <div className="relative z-10 mt-5 space-y-5">
            {/* Name & Rating */}
            <motion.div
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
            >
              <div className="flex items-center justify-between">
                <motion.h3
                  className="text-2xl md:text-3xl font-bold text-black-forest"
                  layout
                >
                  {product.name}
                </motion.h3>
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.span
                      key={star}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.3, delay: 0.4 + star * 0.05, type: "spring", stiffness: 200 }}
                    >
                      <Star
                        size={16}
                        className={
                          star <= Math.round(product.score / 20)
                            ? "fill-yellow text-yellow"
                            : "text-line"
                        }
                      />
                    </motion.span>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Health Score */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.35 }}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold text-sm text-muted">Health Score</p>
                <motion.span
                  layoutId="score-badge"
                  className={`rounded-full ${scoreColor(product.score)} px-4 py-1.5 text-sm font-bold text-white shadow-md`}
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.4, type: "spring", stiffness: 200 }}
                >
                  {product.score}/100
                </motion.span>
              </div>
            </motion.div>

            {/* Score Bar */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 }}
            >
              <div className="h-2 rounded-full bg-subtle overflow-hidden">
                <motion.div
                  layoutId="score-bar"
                  initial={{ width: 0 }}
                  animate={{ width: `${product.score}%` }}
                  transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
                  className={`h-full rounded-full ${scoreColor(product.score)}`}
                />
              </div>
            </motion.div>

            {/* Analysis Tags */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.45 }}
              className="space-y-2.5"
            >
              <AnalysisTag
                icon="✓"
                color="good"
                bgColor="bg-good/15"
                text={product.good}
                delay={0.5}
              />
              <AnalysisTag
                icon="!"
                color="warn"
                bgColor="bg-warn/15"
                text={product.warning}
                delay={0.55}
              />
              <AnalysisTag
                icon="✕"
                color="bad"
                bgColor="bg-bad/15"
                text={product.harmful}
                delay={0.6}
              />
            </motion.div>

            {/* Dots Navigation */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.65 }}
              className="flex items-center justify-between pt-2 border-t border-line"
            >
              <div className="flex gap-2">
                {[0, 1, 2].map((index) => (
                  <motion.div
                    key={index}
                    layoutId={`dot-${index}`}
                    animate={
                      currentSlide === index
                        ? { width: 24, backgroundColor: "var(--color-olive-leaf)" }
                        : { width: 8, backgroundColor: "var(--color-pearl-beige)" }
                    }
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    className="h-2 rounded-full"
                  />
                ))}
              </div>
              <motion.div
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                className="text-olive-leaf opacity-50"
              >
                <ArrowRight size={18} />
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// Separate component for analysis tags to keep HeroCard clean
const AnalysisTag = ({ icon, color, bgColor, text, delay }) => {
  const colorClasses = {
    good: "text-good",
    warn: "text-warn",
    bad: "text-bad",
  };

  const iconBgClasses = {
    good: "bg-good/15",
    warn: "bg-warn/15",
    bad: "bg-bad/15",
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay }}
      className="flex items-center gap-2"
    >
      <span className={`flex h-6 w-6 items-center justify-center rounded-full ${iconBgClasses[color]} ${colorClasses[color]} text-xs font-bold`}>
        {icon}
      </span>
      <span className="text-sm text-ink">{text}</span>
    </motion.div>
  );
};

export default HeroCard;