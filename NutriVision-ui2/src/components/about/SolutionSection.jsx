import Container from "../ui/Container";
import {
  ScanLine,
  Brain,
  BadgeCheck,
  HeartPulse,
} from "lucide-react";

const steps = [
  {
    icon: <ScanLine size={30} />,
    title: "Scan Product",
    description:
      "Scan or upload a packaged food product using your phone camera.",
  },
  {
    icon: <Brain size={30} />,
    title: "AI Analysis",
    description:
      "Our AI identifies ingredients, preservatives and nutrition details.",
  },
  {
    icon: <BadgeCheck size={30} />,
    title: "Health Score",
    description:
      "Each product receives an easy-to-understand health score.",
  },
  {
    icon: <HeartPulse size={30} />,
    title: "Recommendations",
    description:
      "Get healthier alternatives and personalized food suggestions.",
  },
];

const SolutionSection = () => {
  return (
    <section id="solution" className="bg-porcelain py-24">
      <Container>

        {/* Heading */}

        <div className="text-center">

          <span className="rounded-full bg-pearl-beige px-5 py-2 text-sm font-medium text-olive-leaf">
            Our Solution
          </span>

          <h2 className="mt-6">
            How NutriVision Works
          </h2>

          <p className="mx-auto mt-5 max-w-3xl opacity-80">
            From scanning a product to receiving AI-powered insights,
            NutriVision makes understanding food labels effortless.
          </p>

        </div>

        {/* Timeline */}

        <div className="mt-20 grid gap-8 md:grid-cols-2 lg:grid-cols-4">

          {steps.map((step, index) => (

            <div
              key={index}
              className="rounded-4xl bg-cornsilk p-8 text-center shadow transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
            >

              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-olive-leaf text-cornsilk">

                {step.icon}

              </div>

              <h4 className="mt-6">
                {step.title}
              </h4>

              <p className="mt-4 leading-7 opacity-80">
                {step.description}
              </p>

            </div>

          ))}

        </div>

      </Container>
    </section>
  );
};

export default SolutionSection;