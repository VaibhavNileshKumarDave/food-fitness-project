import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import { TriangleAlert, Lightbulb, HeartHandshake } from "lucide-react";
import useScrollReveal from "../hooks/useScrollReveal";

const cards = [
  {
    id: 1,
    icon: TriangleAlert,
    title: "The Problem",
    description:
      "Many people consume packaged food without understanding the ingredients, preservatives, or health risks hidden behind technical labels.",
  },
  {
    id: 2,
    icon: Lightbulb,
    title: "Our Inspiration",
    description:
      "NutriVision was inspired by the idea of making nutrition information simple, transparent, and accessible to everyone.",
  },
  {
    id: 3,
    icon: HeartHandshake,
    title: "Our Mission",
    description:
      "Empower people to make healthier food choices through AI-powered ingredient analysis and personalized recommendations.",
  },
];

const WhySection = () => {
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
    <h2 className="pl-110">Why NutriVision?</h2>

        <SectionHeader
          subtitle="Helping people understand what they eat before it impacts their health."
        />

        <div className="mt-16 grid gap-8 lg:grid-cols-3">

          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.id}
                className="rounded-4xl bg-porcelain p-8 transition-all duration-300 hover:-translate-y-2"
              >
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-pearl-beige">
                  <Icon className="text-olive-leaf" size={30} />
                </div>

                <h4>{card.title}</h4>

                <p className="mt-4 opacity-75 leading-7">
                  {card.description}
                </p>
              </div>
            );
          })}

        </div>

      </Container>
    </section>
  );
};

export default WhySection;