import Container from "../ui/Container";
import Button from "../ui/Button";
import useScrollReveal from "../hooks/useScrollReveal";

const CTA = () => {
  const { ref, visible } = useScrollReveal();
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

        <div className="mx-auto max-w-5xl rounded-[40px] bg-cornsilk px-8 py-16 text-center shadow-lg md:px-16">

          <span className="rounded-full bg-pearl-beige px-4 py-2 text-sm font-semibold text-copperwood">
            🌿 Start Your Healthy Journey
          </span>

          <h2 className="mt-6">
            Ready to Know What's
            <br />
            Inside Your Food?
          </h2>

          <p className="mx-auto mt-6 max-w-2xl opacity-75">
            Scan food products, understand ingredients,
            and receive personalized health recommendations
            powered by Artificial Intelligence.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">

            <Button>
              Scan Product
            </Button>

            <Button variant="secondary">
              Explore Products
            </Button>

          </div>

        </div>

      </Container>

    </section>
  );
};

export default CTA;