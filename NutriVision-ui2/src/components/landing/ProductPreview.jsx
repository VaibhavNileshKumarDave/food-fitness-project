import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import Button from "../ui/Button";
import useScrollReveal from "../hooks/useScrollReveal";
import chips from "../../assets/images/chips2.jpg";

const ProductPreview = () => {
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
        <h2 className="pl-100">Detailed Page Example</h2>

        <SectionHeader
          subtitle="See how NutriVision presents ingredient analysis after scanning a product."
        />

        {/* Card */}

        <div className="mx-auto mt-14 max-w-5xl rounded-4xl bg-cornsilk p-8 shadow-lg">

          <div className="grid items-center gap-10 lg:grid-cols-2">

            {/* Left */}

           <div className="relative flex h-53 w-65 items-center justify-center rounded-3xl bg-vanilla-cream">

  <div className="absolute h-40 w-40 rounded-full bg-pearl-beige blur-3xl opacity-40"></div>

  <img
    src={chips}
    alt="Chips"
    className="relative h-56 object-contain"
  />

</div>

            {/* Right */}

            <div>

              <h3>Lays Chips</h3>

              <p className="mt-2 opacity-70">
                AI analyzed this product successfully.
              </p>

              {/* Score */}

              <div className="mt-6">

                <div className="mb-2 flex justify-between text-sm">

                  <span>Health Score</span>

                  <span>20 / 100</span>

                </div>

                <div className="h-3 rounded-full bg-pearl-beige">

                  <div className="h-3 w-[20%] rounded-full bg-olive-leaf"></div>

                </div>

              </div>

              {/* Good */}

              <div className="mt-8">

                <h5>✅ Good Ingredients</h5>

                <ul className="mt-3 space-y-2 opacity-80">

                  <li>less salted</li>  

                </ul>

              </div>

              {/* Warning */}

              <div className="mt-8">

                <h5>⚠ Warning</h5>

                <ul className="mt-3 opacity-80">

                  <li>Palm Oil</li>
                  <li>Saturated Fat</li>
                  <li>Artificial flavors</li>


                </ul>

              </div>

              {/* Harmful */}

              <div className="mt-8">

                <h5>❌ Harmful</h5>

              

              </div>

              <div className="mt-8">

                <Button>
                  View Complete Report
                </Button>

              </div>

            </div>

          </div>

        </div>

      </Container>
    </section>
  );
};

export default ProductPreview;