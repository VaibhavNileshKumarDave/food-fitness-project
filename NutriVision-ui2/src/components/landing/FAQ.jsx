import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, HelpCircle } from "lucide-react";
import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import faqData from "../data/faq";
import useScrollReveal from "../hooks/useScrollReveal";

const FAQ = () => {
  const { ref, visible } = useScrollReveal({ threshold: 0.1 });
  const [openId, setOpenId] = useState(null);

  const toggleFAQ = (id) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <section
      ref={ref}
      id="faq"
      className="relative min-h-screen w-full snap-start overflow-hidden bg-cornsilk flex items-center"
    >
      {/* Background decoration */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/2 left-1/4 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-olive-leaf/5 blur-3xl" />
      </div>

      <Container className="w-full py-10">
        <motion.div
          initial={{ opacity: 0, x: -60 }}
          animate={visible ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <h2 className="text-center">Frequently Asked Questions</h2>

          <SectionHeader
            subtitle="Everything you need to know about NutriVision."
          />
        </motion.div>

        <div className="mx-auto mt-10 max-w-4xl space-y-3">
          {faqData.map((faq, i) => (
            <motion.div
              key={faq.id}
              initial={{ opacity: 0, x: 80 }}
              animate={visible ? { opacity: 1, x: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.12, ease: "easeOut" }}
            >
              <motion.div
                layout
                className={`rounded-[28px] bg-white/80 backdrop-blur-sm border border-white/50 p-5 shadow-sm transition-all duration-300 ${
                  openId === faq.id ? "shadow-lg border-olive-leaf/20" : "hover:shadow-md"
                }`}
              >
                <button
                  onClick={() => toggleFAQ(faq.id)}
                  className="flex w-full items-center justify-between text-left gap-4"
                >
                  <div className="flex items-start gap-3">
                    <HelpCircle
                      size={22}
                      className={`mt-0.5 flex-shrink-0 transition-colors duration-300 ${
                        openId === faq.id ? "text-olive-leaf" : "text-gray-300"
                      }`}
                    />
                    <h4>{faq.question}</h4>
                  </div>

                  <motion.div
                    animate={{ rotate: openId === faq.id ? 45 : 0 }}
                    transition={{ duration: 0.3 }}
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full transition-colors ${
                      openId === faq.id
                        ? "bg-olive-leaf text-white"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    <Plus size={18} />
                  </motion.div>
                </button>

                <AnimatePresence>
                  {openId === faq.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: "easeInOut" }}
                      className="overflow-hidden"
                    >
                      <div className="mt-4 border-l-2 border-olive-leaf/20 pl-6">
                        <p className="text-gray-600 leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default FAQ;
