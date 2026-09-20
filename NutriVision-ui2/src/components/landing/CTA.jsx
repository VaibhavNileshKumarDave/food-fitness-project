import { motion } from "framer-motion";
import { Scan, Sparkles, ArrowUpRight } from "lucide-react";
import Container from "../ui/Container";
import useScrollReveal from "../hooks/useScrollReveal";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.2 });
  const navigate = useNavigate();

  return (
    <section
      ref={ref}
      id="cta"
      className="relative min-h-screen w-full overflow-hidden bg-cornsilk flex items-center"
    >
      {/* Decorative elements */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-10 right-1/4 h-48 w-48 rounded-full bg-olive-leaf/10 blur-3xl" />
        <div className="absolute bottom-10 left-1/3 h-48 w-48 rounded-full bg-copperwood/10 blur-3xl" />
      </div>

      <Container>
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.9 }}
          animate={visible ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.8, ease: "easeOut", type: "spring", stiffness: 80 }}
          className="mx-auto max-w-5xl rounded-[40px] bg-black-forest px-8 py-16 text-center shadow-2xl relative overflow-hidden md:px-16"
        >
          {/* Inner decorative glow */}
          <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-olive-leaf/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-60 w-60 rounded-full bg-copperwood/10 blur-3xl" />

          {/* Badge */}
          <motion.span
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-cornsilk backdrop-blur-sm border border-white/10"
            initial={{ opacity: 0, y: -10 }}
            animate={visible ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.2 }}
          >
            <Sparkles size={16} className="text-yellow" />
            Start Your Healthy Journey
          </motion.span>

          {/* Heading */}
          <motion.h2
            className="mt-6 text-cornsilk"
            initial={{ opacity: 0 }}
            animate={visible ? { opacity: 1 } : {}}
            transition={{ delay: 0.3 }}
          >
            Ready to Know What's
            <br />
            <span className="text-copperwood">Inside</span> Your Food?
          </motion.h2>

          {/* Description */}
          <motion.p
            className="mx-auto mt-6 max-w-2xl text-cornsilk/70 leading-relaxed"
            initial={{ opacity: 0 }}
            animate={visible ? { opacity: 1 } : {}}
            transition={{ delay: 0.4 }}
          >
            Scan food products, understand ingredients,
            and receive personalized health recommendations
            powered by Artificial Intelligence.
          </motion.p>

          {/* Buttons */}
          <motion.div
            className="mt-10 flex flex-col justify-center gap-4 sm:flex-row"
            initial={{ opacity: 0, y: 20 }}
            animate={visible ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.5 }}
          >
            {/* ★ FIX: Use plain button with white bg & dark text for visibility on dark card */}
            <button
              onClick={() => navigate("/scan")}
              className="group flex items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-semibold text-black-forest shadow-lg transition-all duration-300 hover:bg-cornsilk hover:scale-105 active:scale-95"
            >
              <Scan size={18} />
              Scan Product
              <ArrowUpRight
                size={16}
                className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </button>

            <button
              onClick={() => navigate("/products")}
              className="group flex items-center justify-center gap-2 rounded-full border-2 border-cornsilk/30 px-7 py-3.5 font-semibold text-cornsilk transition-all duration-300 hover:bg-white/10 hover:border-cornsilk/50"
            >
              Explore Products
            </button>
          </motion.div>
        </motion.div>
      </Container>
    </section>
  );
};

export default CTA;
