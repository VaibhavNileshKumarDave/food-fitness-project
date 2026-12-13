import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Container from "../ui/Container";
import useScrollReveal from "../hooks/useScrollReveal";

const Banner = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.15 });

  return (
    <section
      ref={ref}
      id="banner"
      className="relative w-full overflow-hidden bg-cornsilk pt-6 pb-4 md:pt-10 md:pb-8"
    >
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={visible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <Link
            to="/scan"
            aria-label="Start scanning your food with NutriVision"
            className="group block overflow-hidden rounded-3xl shadow-xl shadow-black-forest/10 ring-1 ring-black-forest/10 md:rounded-[2rem]"
          >
            <picture>
              <source srcSet="/banner.webp" type="image/webp" />
              <img
                src="/banner.png"
                alt="NutriVision — know what you eat before you consume it"
                loading="lazy"
                className="h-auto w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
            </picture>
          </Link>
        </motion.div>
      </Container>
    </section>
  );
};

export default Banner;
