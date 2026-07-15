import { Star, Sparkles, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const scoreColor = (score) => {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-red-500";
};

const HeroCard = ({ product, currentSlide }) => {
  const Icon = product.icon;

  return (
    <div className="relative flex justify-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={product.id}
          initial={false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
          className="w-full max-w-sm rounded-[32px] bg-white p-6 m-6 shadow-xl border border-white/60 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1.5"
        >
          {/* Icon Area */}
          <div className={`relative flex h-44 items-center justify-center overflow-hidden rounded-[24px] bg-gradient-to-br ${product.color}`}>
            {/* Glow effect */}
            <div className="absolute h-32 w-32 rounded-full bg-white/20 blur-2xl" />

            {/* Icon circle */}
            <motion.div
              className={`relative z-10 flex h-28 w-28 items-center justify-center rounded-3xl ${product.iconBg} shadow-lg`}
              animate={{ rotate: [0, 4, 0, -4, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            >
              <Icon size={64} className={product.iconColor} strokeWidth={1.5} />
            </motion.div>

            {/* Floating sparkles */}
            <Sparkles size={20} className="absolute top-4 right-6 text-yellow-400/60" />
            <Sparkles size={14} className="absolute bottom-6 left-8 text-yellow-400/40" />
          </div>

          {/* Product Details */}
          <div className="mt-5">
            {/* Name & Rating */}
            <div className="flex items-center justify-between">
              <h3 className="text-4xl">{product.name}</h3>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={16}
                    className={
                      star <= Math.round(product.score / 20)
                        ? "fill-amber-400 text-amber-400"
                        : "text-gray-200"
                    }
                  />
                ))}
              </div>
            </div>

            {/* Health Score */}
            <div className="mt-5 flex items-center justify-between">
              <p className="font-semibold text-sm text-gray-600">Health Score</p>
              <span
                className={`rounded-full ${scoreColor(product.score)} px-4 py-1.5 text-sm font-bold text-white shadow-md`}
              >
                {product.score}/100
              </span>
            </div>

            {/* Score Bar */}
            <div className="mt-3 h-2 rounded-full bg-gray-100 overflow-hidden">
              <motion.div
                key={product.score}
                initial={{ width: 0 }}
                animate={{ width: `${product.score}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className={`h-full rounded-full ${scoreColor(product.score)}`}
              />
            </div>

            {/* Analysis Tags */}
            <div className="mt-6 space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-xs font-bold">✓</span>
                <span className="text-sm text-gray-700">{product.good}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-600 text-xs font-bold">!</span>
                <span className="text-sm text-gray-700">{product.warning}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-500 text-xs font-bold">✕</span>
                <span className="text-sm text-gray-700">{product.harmful}</span>
              </div>
            </div>

            {/* Dots Navigation */}
            <div className="mt-6 flex items-center justify-between">
              <div className="flex gap-2">
                {[0, 1, 2].map((index) => (
                  <motion.div
                    key={index}
                    animate={
                      currentSlide === index
                        ? { width: 24, backgroundColor: "var(--color-olive-leaf)" }
                        : { width: 8, backgroundColor: "var(--color-pearl-beige)" }
                    }
                    transition={{ duration: 0.3 }}
                    className="h-2 rounded-full"
                  />
                ))}
              </div>
              <ArrowRight size={18} className="text-olive-leaf opacity-50" />
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default HeroCard;
