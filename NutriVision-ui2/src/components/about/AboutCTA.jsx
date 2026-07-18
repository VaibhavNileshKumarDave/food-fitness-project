import { Link } from "react-router-dom";
import Container from "../ui/Container";

const AboutCTA = () => {
  return (
    <section className="bg-olive-leaf py-24">
      <Container>
        <div className="rounded-4xl bg-copperwood px-8 py-16 text-center text-cornsilk shadow-xl">

          <h2 className="text-4xl font-bold">
            Ready to Make Healthier Food Choices?
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-cornsilk/80">
            Scan food products, understand ingredients, and make smarter
            decisions with AI-powered insights.
          </p>

          <Link
            to="/products"
            className="mt-10 inline-block rounded-full bg-yellow px-8 py-4 font-semibold text-black-forest transition hover:scale-105"
          >
            Explore Products
          </Link>

        </div>
      </Container>
    </section>
  );
};

export default AboutCTA;