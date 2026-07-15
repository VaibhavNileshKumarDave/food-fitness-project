import {
  ScanLine,
  BrainCircuit,
  BadgeCheck,
} from "lucide-react";

import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import useScrollReveal from "../hooks/useScrollReveal";

const steps = [
  {
    id: 1,
    title: "Scan Product",
    description: "Scan or upload a food product.",
    icon: ScanLine,
  },
  {
    id: 2,
    title: "AI Analysis",
    description: "AI analyzes every ingredient.",
    icon: BrainCircuit,
  },
  {
    id: 3,
    title: "View Result",
    description: "Get your health score instantly.",
    icon: BadgeCheck,
  },
];

const HowToUse = () => {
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
            <h2 className="pl-135">How to Use</h2>

        <SectionHeader
          subtitle="Three simple steps to analyze your food."
        />

        <div className="flex flex-col items-center justify-between gap-10 lg:flex-row">

          {steps.map((step, index) => {
            const Icon = step.icon;

            return (
              <div
                key={step.id}
                className="flex items-center"
              >
                {/* Step */}

                <div className="flex flex-col items-center text-center">

                  {/* Circle */}

                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-pearl-beige">

                    <Icon
                      size={34}
                      className="text-olive-leaf"
                    />

                  </div>

                  {/* Number */}

                  <span className="mt-4 text-sm font-semibold text-copperwood">
                    Step {step.id}
                  </span>

                  {/* Title */}

                  <h4 className="mt-3">
                    {step.title}
                  </h4>

                  {/* Description */}

                  <p className="mt-2 max-w-55 opacity-70">
                    {step.description}
                  </p>

                </div>

                {/* Arrow */}

                {index !== steps.length - 1 && (
                  <div className="mx-8 hidden lg:block text-olive-leaf text-7xl pl-25">
                    →
                  </div>
                )}

              </div>
            );
          })}

        </div>
      </Container>
    </section>
  );
};

export default HowToUse;