import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import Container from "../ui/Container";
import SectionHeader from "../ui/SectionHeader";
import faqData from "../data/faq";
import useScrollReveal from "../hooks/useScrollReveal";

const FAQ = () => {
  const { ref, visible } = useScrollReveal();
  const [openId, setOpenId] = useState(null);

  const toggleFAQ = (id) => {
    setOpenId(openId === id ? null : id);
  };

  return (
<section
  ref={ref}
  className={`min-h-screen bg-porcelain pt-36 transition-all duration-1000 ${
    visible
      ? "opacity-100 translate-y-0"
      : "opacity-0 translate-y-12"
  }`}
>      <Container>
    <h2 className="pl-90">Frequantly Asked Questions</h2>
        <SectionHeader
          subtitle="Everything you need to know about NutriVision."
        />

        <div className="mx-auto mt-16 max-w-4xl space-y-5">

          {faqData.map((faq) => (
            <div
              key={faq.id}
              className="rounded-[28px] bg-cornsilk p-6"
            >
              <button
                onClick={() => toggleFAQ(faq.id)}
                className="flex w-full items-center justify-between text-left"
              >
                <h5>{faq.question}</h5>

                {openId === faq.id ? (
                  <Minus />
                ) : (
                  <Plus />
                )}
              </button>

              {openId === faq.id && (
                <p className="mt-5 leading-7 opacity-75">
                  {faq.answer}
                </p>
              )}
            </div>
          ))}

        </div>

      </Container>
    </section>
  );
};

export default FAQ;