import { motion } from "framer-motion";
import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import { TriangleAlert, Lightbulb, HeartHandshake, ArrowRight } from "lucide-react";
import useScrollReveal from "../hooks/useScrollReveal";

const cards = [
  {
    id: 1,
    icon: TriangleAlert,
    title: "The Problem",
    description:
      "Many people consume packaged food without understanding the ingredients, preservatives, or health risks hidden behind technical labels.",
    gradient: "from-copperwood/[0.06] to-copperwood/[0.02]",
    iconBg: "bg-copperwood/10",
    iconColor: "text-copperwood",
  },
  {
    id: 2,
    icon: Lightbulb,
    title: "Our Inspiration",
    description:
      "NutriVision was inspired by the idea of making nutrition information simple, transparent, and accessible to everyone, everywhere.",
    gradient: "from-olive-leaf/[0.06] to-olive-leaf/[0.02]",
    iconBg: "bg-olive-leaf/10",
    iconColor: "text-olive-leaf",
  },
  {
    id: 3,
    icon: HeartHandshake,
    title: "Our Mission",
    description:
      "Empower people to make healthier food choices through AI-powered ingredient analysis and personalized recommendations.",
    gradient: "from-sunlit-clay/[0.06] to-sunlit-clay/[0.02]",
    iconBg: "bg-sunlit-clay/15",
    iconColor: "text-copperwood",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.2 },
  },
};

const cardVariants = {
  hidden: {
    opacity: 0,
    y: 50,
    scale: 0.92,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const WhySection = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.1 });

  return (
    <section
      ref={ref}
      id="why"
      className="relative min-h-screen w-full snap-start overflow-hidden bg-porcelain flex items-center"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-20 -left-20 h-80 w-80 rounded-full bg-copperwood/5 blur-3xl" />
        <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-olive-leaf/5 blur-3xl" />
      </div>

      <Container className="w-full py-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={visible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-center">Why NutriVision?</h2>

          <SectionHeader
            subtitle="Helping people understand what they eat before it impacts their health."
          />
        </motion.div>

        <motion.div
          className="mt-12 grid gap-6 lg:grid-cols-3"
          variants={containerVariants}
          initial="hidden"
          animate={visible ? "visible" : "hidden"}
        >
          {cards.map((card, i) => {
            const Icon = card.icon;

            return (
              <motion.div
                key={card.id}
                variants={cardVariants}
                whileHover={{ y: -10, scale: 1.02, transition: { duration: 0.3 } }}
                className={`group rounded-[32px] bg-white/80 backdrop-blur-sm border border-white/50 p-8 shadow-lg transition-all duration-300 hover:shadow-2xl bg-gradient-to-br ${card.gradient}`}
              >
                <motion.div
                  className={`mb-6 flex h-16 w-16 items-center justify-center rounded-2xl ${card.iconBg} shadow-sm`}
                  whileHover={{ rotate: 15, scale: 1.1 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <Icon className={card.iconColor} size={30} />
                </motion.div>

                <h4>{card.title}</h4>

                <p className="mt-4 text-gray-600 leading-relaxed">
                  {card.description}
                </p>

                <div className="mt-6 flex items-center gap-1 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span className="text-olive-leaf">Learn more</span>
                  <ArrowRight size={14} className="text-olive-leaf" />
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </Container>
    </section>
  );
};

export default WhySection;
