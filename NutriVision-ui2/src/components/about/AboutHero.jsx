import { Leaf } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Container from "../ui/Container";
import Button from "../ui/Button";

const AboutHero = () => {
  const navigate = useNavigate();

  const scrollToSolution = () => {
    document
      .getElementById("solution")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className="py-24">
      <Container>

        <div className="grid items-center gap-16 lg:grid-cols-2">

          {/* Left */}

          <div>

            <span className="inline-flex items-center gap-2 rounded-full bg-pearl-beige px-5 py-2 text-sm font-medium text-olive-leaf">
              <Leaf size={16} /> About NutriVision
            </span>

            <h1 className="mt-8">
              Building Healthier
              <br />
              Food Choices
              <br />
              With AI.
            </h1>

            <p className="mt-6 max-w-xl opacity-80">
              NutriVision helps people understand packaged food before
              purchasing it. Using AI-powered ingredient analysis,
              nutrition insights and personalized recommendations,
              we make healthy eating simple and accessible.
            </p>

            <div className="mt-10 flex gap-4">

              <Button onClick={() => navigate("/products")}>
                Explore Products
              </Button>

              <Button variant="secondary" onClick={scrollToSolution}>
                Learn More
              </Button>

            </div>

          </div>

          {/* Right */}

          <div className="flex justify-center">

            <div className="relative h-105 w-105 rounded-[40px] overflow-hidden shadow-2xl">
              <img
                src="/aboutus/pexels-paolo-sanchez-2149881372-34357798.jpg"
                alt="Healthy food analysis with AI"
                className="h-full w-full object-cover"
              />
            </div>

          </div>

        </div>

      </Container>
    </section>
  );
};

export default AboutHero;