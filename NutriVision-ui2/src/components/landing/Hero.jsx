import { useEffect, useState } from "react";
import Container from "../ui/Container";
import Button from "../ui/Button";
import HeroCard from "./HeroCard";
import slides from "./slides";
import useScrollReveal from "../hooks/useScrollReveal";

const Hero = () => {

  const [currentSlide, setCurrentSlide] = useState(0);
const { ref, visible } = useScrollReveal();
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
   <section
  ref={ref}
  className={`min-h-screen bg-porcelain pt-36 transition-all duration-1000 ${
    visible
      ? "opacity-100 translate-y-0"
      : "opacity-0 translate-y-12"
  }`}
>
      <Container>
        <div className="grid items-center gap-16 lg:grid-cols-2">

          {/* Left Section */}

          <div>
            <span className="inline-flex rounded-full bg-pearl-beige px-5 py-2 text-sm font-medium">
              🌿 AI Powered Food Analysis
            </span>

            <h1 className="mt-8 max-w-xl">
              Know What You Eat,
              <br />
              Before You Consume.
            </h1>

            <p className="mt-6 max-w-lg opacity-80">
              Scan packaged food products and instantly get AI-powered ingredient
              analysis, health score and personalized recommendations.
            </p>

            <div className="mt-10 flex gap-4">
              <Button>Scan Product</Button>

              <Button variant="secondary">
                Explore
              </Button>
            </div>
          </div>

          {/* Right Section */}

          <HeroCard
            product={slides[currentSlide]}
            currentSlide={currentSlide}
          />

        </div>
      </Container>
    </section>
  );
};

export default Hero;