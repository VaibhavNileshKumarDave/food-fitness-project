import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import FeatureCard from "./FeatureCard";
import features from "../data/features";
import useScrollReveal from "../hooks/useScrollReveal";


const Features = () => {
  const { ref, visible } = useScrollReveal();
  return (
<section
  ref={ref}
  className={`min-h-screen bg-porcelain pt-36 transition-all duration-1000 ${
    visible
      ? "opacity-100 translate-y-0"
      : "opacity-0 translate-y-12"
  }`}
>      <Container>
        <h2 className="pl-145">Features</h2>
        <SectionHeader
          subtitle="Discover powerful AI-driven tools that help you understand every ingredient before it reaches your body."
        />

        <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">

          {features.map((feature) => (
            <FeatureCard
              key={feature.id}
              {...feature}
            />
          ))}

        </div>

      </Container>
    </section>
  );
};

export default Features;