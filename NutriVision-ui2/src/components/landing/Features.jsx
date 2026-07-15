import { motion } from "framer-motion";
import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import FeatureCard from "./FeatureCard";
import features from "../data/features";
import useScrollReveal from "../hooks/useScrollReveal";

const Features = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.1 });

  return (
    <section
      ref={ref}
      id="features"
      className="relative min-h-screen w-full snap-start overflow-hidden bg-porcelain flex items-center"
    >
      {/* Background decorations */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-40 left-20 h-72 w-72 rounded-full bg-olive-leaf/5 blur-3xl" />
        <div className="absolute bottom-40 right-20 h-72 w-72 rounded-full bg-copperwood/5 blur-3xl" />
      </div>

      <Container className="w-full">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={visible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-center">Features</h2>

          <SectionHeader
            subtitle="Discover powerful AI-driven tools that help you understand every ingredient before it reaches your body."
          />
        </motion.div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <FeatureCard
              key={feature.id}
              {...feature}
              index={index}
            />
          ))}
        </div>
      </Container>
    </section>
  );
};

export default Features;
