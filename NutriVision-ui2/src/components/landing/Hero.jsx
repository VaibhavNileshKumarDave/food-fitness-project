import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Scan, Sparkles, ArrowRight } from "lucide-react";
import Container from "../ui/Container";
import Button from "../ui/Button";
import HeroCard from "./HeroCard";
import slides from "./slides";
import { useNavigate } from "react-router-dom";
import useScrollReveal from "../hooks/useScrollReveal";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15, delayChildren: 0.2 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

const Hero = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { ref, visible } = useScrollReveal({ threshold: 0.1 });

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const navigate = useNavigate();
  return (
    <section
      ref={ref}
      id="hero"
      className="relative min-h-screen w-full overflow-hidden bg-cornsilk flex items-center pt-14 md:pt-0"
    >
      {/* Decorative background elements */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-olive-leaf/5 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-copperwood/5 blur-3xl" />
        <div className="absolute top-1/3 right-1/4 h-40 w-40 rounded-full bg-pearl-beige/30 blur-2xl" />
      </div>

      <Container>
        <motion.div
          className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16"
          variants={containerVariants}
          initial="hidden"
          animate={visible ? "visible" : "hidden"}
        >
          {/* Left Section */}
          <div className="relative z-10">
            <motion.div variants={itemVariants}>
              <span className="inline-flex items-center gap-2 rounded-full bg-olive-leaf/10 px-5 py-2 text-sm font-semibold text-olive-leaf backdrop-blur-sm border border-olive-leaf/20">
                <Sparkles size={16} className="text-copperwood" />
                AI Powered Food Analysis
              </span>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="mt-8 max-w-xl leading-[1.05]"
            >
              Know What You Eat,
              <br />
              <span className="text-olive-leaf">Before</span> You Consume.
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-6 max-w-lg text-muted leading-relaxed"
            >
              Scan packaged food products and instantly get AI-powered ingredient
              analysis, health scores, and personalized recommendations — all in
              seconds.
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="mt-10 flex flex-col gap-4 sm:flex-row"
            >
              <Button
                className="group flex items-center gap-2"
                onClick={() => navigate("/scan")}
              >
                <Scan size={18} />
                Scan Product
                <ArrowRight
                  size={16}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Button>

              <Button
                variant="secondary"
                className="group flex items-center gap-2"
                onClick={() => navigate("/products")}
              >
                Explore Products
              </Button>
            </motion.div>

            {/* Stats row */}
            <motion.div
              variants={itemVariants}
              className="mt-12 flex items-center gap-8"
            >
              <div>
                <p className="text-2xl font-bold text-black-forest">10K+</p>
                <p className="text-xs text-faint mt-1">Products Analyzed</p>
              </div>
              <div className="h-10 w-px bg-line" />
              <div>
                <p className="text-2xl font-bold text-black-forest">5K+</p>
                <p className="text-xs text-faint mt-1">Happy Users</p>
              </div>
              <div className="h-10 w-px bg-line" />
              <div>
                <p className="text-2xl font-bold text-black-forest">98%</p>
                <p className="text-xs text-faint mt-1">Accuracy</p>
              </div>
            </motion.div>
          </div>
          

          {/* Right Section - Hero Card */}
          <motion.div
            variants={itemVariants}
            className="relative"
          >
            <HeroCard
              product={slides[currentSlide]}
              currentSlide={currentSlide}
            />
          </motion.div>
        </motion.div>
      </Container>
    </section>
  );
};

export default Hero;
