import { motion } from "framer-motion";
import {
  ScanLine,
  BrainCircuit,
  BadgeCheck,
  ArrowRight,
} from "lucide-react";

import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import useScrollReveal from "../hooks/useScrollReveal";

const steps = [
  {
    id: 1,
    title: "Scan Product",
    description: "Scan or upload a food product barcode or image to get started instantly.",
    icon: ScanLine,
    side: "left",
  },
  {
    id: 2,
    title: "AI Analysis",
    description: "Our advanced AI analyzes every ingredient and generates a detailed health report.",
    icon: BrainCircuit,
    side: "top",
  },
  {
    id: 3,
    title: "View Result",
    description: "Get your health score, ingredient breakdown, and personalized recommendations.",
    icon: BadgeCheck,
    side: "right",
  },
];

const getStepVariants = (side) => ({
  hidden: {
    opacity: 0,
    x: side === "left" ? -80 : side === "right" ? 80 : 0,
    y: side === "top" ? -40 : 0,
    scale: 0.8,
  },
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.6, ease: "easeOut" },
  },
});

const arrowVariants = {
  hidden: { opacity: 0, scaleX: 0 },
  visible: {
    opacity: 1,
    scaleX: 1,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

const HowToUse = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.1 });

  return (
    <section
      ref={ref}
      id="how-to-use"
      className="relative min-h-screen w-full snap-start overflow-hidden bg-cornsilk flex items-center"
    >
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/3 left-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-olive-leaf/5 blur-3xl" />
      </div>

      <Container className="w-full py-10">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={visible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-center">How to Use</h2>

          <SectionHeader
            subtitle="Three simple steps to analyze your food and make healthier choices."
          />
        </motion.div>

        <motion.div
          className="mt-12 flex flex-col items-center justify-between gap-8 lg:flex-row"
          initial="hidden"
          animate={visible ? "visible" : "hidden"}
        >
          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <motion.div
                key={step.id}
                variants={getStepVariants(step.side)}
                className="flex items-center"
              >
                <div className="flex flex-col items-center text-center">
                  {/* Icon Circle */}
                  <motion.div
                    className="flex h-24 w-24 items-center justify-center rounded-[28px] bg-white shadow-lg border border-white/50"
                    whileHover={{ scale: 1.08, rotate: -3 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <Icon size={42} className="text-olive-leaf" strokeWidth={1.5} />
                  </motion.div>

                  {/* Step Number Badge */}
                  <motion.span
                    className="mt-4 inline-flex items-center gap-1 rounded-full bg-copperwood/10 px-4 py-1.5 text-xs font-bold text-copperwood"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={visible ? { opacity: 1, scale: 1 } : {}}
                    transition={{ delay: 0.3 + index * 0.2, type: "spring" }}
                  >
                    Step {step.id}
                  </motion.span>

                  {/* Title */}
                  <h4 className="mt-4">{step.title}</h4>

                  {/* Description */}
                  <p className="mt-3 max-w-56 text-gray-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>

                {/* Arrow between steps */}
                {index !== steps.length - 1 && (
                  <motion.div
                    variants={arrowVariants}
                    className="mx-8 hidden text-olive-leaf/30 lg:block"
                  >
                    <ArrowRight size={48} strokeWidth={1} />
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </Container>
    </section>
  );
};

export default HowToUse;
