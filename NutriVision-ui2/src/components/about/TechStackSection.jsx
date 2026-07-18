import Container from "../ui/Container";
import techStack from "../data/techStack";

const TechStackSection = () => {
  return (
    <section className="bg-porcelain py-24">
      <Container>
        <div className="text-center">
          <span className="rounded-full bg-pearl-beige px-5 py-2 text-sm font-medium text-olive-leaf">
            Technology Stack
          </span>

          <h2 className="mt-6">
            Powered by Modern Technologies
          </h2>

          <p className="mx-auto mt-5 max-w-3xl opacity-80">
            NutriVision combines modern web development with Artificial
            Intelligence to provide quick and reliable food analysis.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
          {techStack.map((tech) => (
            <div
              key={tech.name}
              className="rounded-3xl bg-cornsilk p-6 text-center shadow transition duration-300 hover:-translate-y-2 hover:shadow-xl"
            >
              <img src={tech.icon} alt={tech.name} className="mx-auto h-12 w-12 object-contain" />

              <h4 className="mt-4 text-lg font-semibold">
                {tech.name}
              </h4>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default TechStackSection; 