import Hero from "../components/landing/Hero";
import Features from "../components/landing/Features";
import HowToUse from "../components/landing/HowToUse";
import ProductPreview from "../components/landing/ProductPreview";
import WhySection from "../components/landing/WhySection";
import FAQ from "../components/landing/FAQ";
import CTA from "../components/landing/CTA";

const LandingPage = () => {
  return (
    <>
      <Hero />
      <Features />
      <HowToUse />
      <ProductPreview />
      <WhySection />
      <FAQ />
      <CTA />
    </>
  );
};

export default LandingPage;
