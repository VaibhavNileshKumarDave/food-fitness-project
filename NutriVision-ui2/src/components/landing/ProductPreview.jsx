import { motion } from "framer-motion";
import {
  Package,
  SearchCheck,
  ClipboardList,
  Heart,
  AlertTriangle,
  Ban,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import Button from "../ui/Button";
import useScrollReveal from "../hooks/useScrollReveal";
import { useNavigate } from "react-router-dom";

const ProductPreview = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.15 });
  const navigate = useNavigate();

  return (
    <section
      ref={ref}
      id="preview"
      className="relative min-h-screen w-full overflow-hidden bg-cornsilk flex items-center"
    >
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-20 left-10 h-60 w-60 rounded-full bg-olive-leaf/5 blur-3xl" />
        <div className="absolute bottom-20 right-10 h-60 w-60 rounded-full bg-copperwood/5 blur-3xl" />
      </div>

      <Container className="w-full py-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, filter: "blur(8px)" }}
          animate={visible ? { opacity: 1, scale: 1, filter: "blur(0px)" } : {}}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <SectionHeader
            title="Detailed Analysis Preview"
            subtitle="See how NutriVision presents ingredient analysis after scanning a product."
          />
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 60, rotateX: 10 }}
          animate={visible ? { opacity: 1, y: 0, rotateX: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.2, ease: "easeOut" }}
          className="mx-auto mt-10 max-w-5xl rounded-[40px] bg-white/80 backdrop-blur-sm p-8 shadow-xl border border-white/50 lg:p-10"
        >
          <div className="grid items-center gap-10 lg:grid-cols-2">
            {/* Left - Big Product Icon */}
            <div className="relative flex h-72 items-center justify-center rounded-3xl bg-gradient-to-br from-olive-leaf/5 via-copperwood/5 to-subtle overflow-hidden lg:h-96">
              {/* Background glow */}
              <div className="absolute h-56 w-56 rounded-full bg-olive-leaf/10 blur-3xl" />

              {/* Big central product icon */}
              <motion.div
                className="relative z-10 flex flex-col items-center gap-4"
                animate={{ y: [0, -8, 0], rotate: [0, 2, 0, -2, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              >
                {/* Main icon - big product representation */}
                <motion.div
                  className="flex h-36 w-36 items-center justify-center rounded-[32px] bg-white shadow-xl"
                  animate={{ boxShadow: ["0 0 0 0 rgba(96, 108, 56, 0.3)", "0 0 0 20px rgba(96, 108, 56, 0)", "0 0 0 0 rgba(96, 108, 56, 0.3)"] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                >
                  <Package size={80} className="text-olive-leaf" strokeWidth={1.2} />
                </motion.div>

                {/* Animated scanning ring */}
                <motion.div
                  className="absolute inset-0 rounded-[32px] border-2 border-olive-leaf/30"
                  animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                />

                {/* Floating analysis icons */}
                <div className="flex gap-4">
                  <motion.div
                    className="flex h-12 w-12 items-center justify-center rounded-xl bg-good/15 shadow-md"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                  >
                    <Heart size={24} className="text-good" />
                  </motion.div>
                  <motion.div
                    className="flex h-12 w-12 items-center justify-center rounded-xl bg-warn/15 shadow-md"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                  >
                    <AlertTriangle size={24} className="text-warn" />
                  </motion.div>
                  <motion.div
                    className="flex h-12 w-12 items-center justify-center rounded-xl bg-bad/15 shadow-md"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 1.0 }}
                  >
                    <Ban size={24} className="text-bad" />
                  </motion.div>
                </div>
              </motion.div>

              {/* Corner decorative */}
              <SearchCheck size={28} className="absolute top-6 right-8 text-good/30" />
              <ClipboardList size={24} className="absolute bottom-8 left-8 text-olive-leaf/20" />
              <Sparkles size={18} className="absolute top-10 left-10 text-yellow/40" />
            </div>

            {/* Right - Product Info */}
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-leaf/10">
                  <Package size={22} className="text-olive-leaf" />
                </div>
                <div>
                  <h3 className="text-2xl">Sample Product</h3>
                  <p className="text-sm text-faint mt-0.5">AI Analysis Result</p>
                </div>
              </div>

              <p className="opacity-70">
                AI analyzed this product successfully. Here's a breakdown of
                what was found.
              </p>

              {/* Score */}
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">Health Score</span>
                  <span className="font-bold text-olive-leaf">20 / 100</span>
                </div>
                <div className="h-3 rounded-full bg-subtle">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={visible ? { width: "20%" } : { width: 0 }}
                    transition={{ duration: 1, delay: 0.8, ease: "easeOut" }}
                    className="relative h-3 rounded-full bg-gradient-to-r from-bad/60 to-bad"
                  >
                    <div className="absolute -right-1.5 -top-1.5 h-6 w-6 rounded-full border-2 border-white bg-bad shadow-md" />
                  </motion.div>
                </div>
              </div>

              {/* Analysis sections */}
              <div className="mt-8 grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-good/10 p-4 text-center">
                  <Heart size={20} className="mx-auto text-good" />
                  <p className="mt-2 text-xs font-semibold text-good">Good</p>
                  <p className="mt-0.5 text-xs text-muted">Low Salt</p>
                </div>
                <div className="rounded-2xl bg-warn/10 p-4 text-center">
                  <AlertTriangle size={20} className="mx-auto text-warn" />
                  <p className="mt-2 text-xs font-semibold text-warn">Warning</p>
                  <p className="mt-0.5 text-xs text-muted">Palm Oil</p>
                </div>
                <div className="rounded-2xl bg-bad/10 p-4 text-center">
                  <Ban size={20} className="mx-auto text-bad" />
                  <p className="mt-2 text-xs font-semibold text-bad">Harmful</p>
                  <p className="mt-0.5 text-xs text-muted">Saturated Fat</p>
                </div>
              </div>

              <div className="mt-8">
                <Button
                  className="group flex items-center gap-2"
                  onClick={() => navigate("/products")}
                >
                  View Complete Report
                  <ArrowUpRight
                    size={16}
                    className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
};

export default ProductPreview;
