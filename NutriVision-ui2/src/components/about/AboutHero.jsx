import { Leaf } from "lucide-react";
import Container from "../ui/Container";
import Button from "../ui/Button";

const AboutHero = () => {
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

              <Button>
                Explore Products
              </Button>

              <Button variant="secondary">
                Learn More
              </Button>

            </div>

          </div>

          {/* Right */}

          <div className="flex justify-center">

            <div className="flex h-105 w-105 items-center justify-center rounded-[40px] bg-vanilla-cream shadow-lg">

              <span className="text-lg opacity-60">

                Illustration / AI Image

              </span>

            </div>

          </div>

        </div>

      </Container>
    </section>
  );
};

export default AboutHero;