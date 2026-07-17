import Container from "../ui/Container";

const WhySection = () => {
  return (
    <section className="bg-vanilla-cream py-24">

      <Container>

        {/* Heading */}

        <div className="text-center">

          <span className="rounded-full bg-pearl-beige px-5 py-2 text-sm font-medium text-olive-leaf">
            Why NutriVision?
          </span>

          <h2 className="mt-6">
            Making Healthy Choices
            <br />
            Simple & Transparent
          </h2>

          <p className="mx-auto mt-5 max-w-3xl opacity-80">
            Millions of people consume packaged food every day without
            understanding what the ingredients actually mean. NutriVision
            bridges this gap using Artificial Intelligence.
          </p>

        </div>

        {/* Cards */}

        <div className="mt-16 grid gap-8 md:grid-cols-2">

          {/* Problem */}

          <div className="rounded-4xl bg-cornsilk p-8 shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">

            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl">
              ⚠️
            </div>

            <h4>Problem</h4>

            <p className="mt-4 opacity-80 leading-8">
              Ingredient labels are often confusing and difficult to
              understand. Consumers struggle to identify harmful
              ingredients, preservatives, and unhealthy additives,
              making informed food choices challenging.
            </p>

          </div>

          {/* Solution */}

          <div className="rounded-4xl bg-cornsilk p-8 shadow-md transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">

            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl">
              🌿
            </div>

            <h4>Our Solution</h4>

            <p className="mt-4 opacity-80 leading-8">
              NutriVision scans packaged food products using AI,
              analyzes ingredients instantly, generates a health
              score, highlights harmful substances, and recommends
              healthier alternatives.
            </p>

          </div>

        </div>

      </Container>

    </section>
  );
};

export default WhySection;