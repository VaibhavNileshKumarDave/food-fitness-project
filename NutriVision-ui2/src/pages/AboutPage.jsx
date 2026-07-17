import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import AboutHero from "../components/about/AboutHero";
import SolutionSection from "../components/about/SolutionSection";
import TechStackSection from "../components/about/TechStackSection";
import AboutCTA from "../components/about/AboutCTA";
import TeamSection from "../components/about/TeamSection";

const AboutPage = () => {
  return (
    <>
      <Navbar />

      <main className="bg-porcelain pt-32">
        <AboutHero />
        <SolutionSection />
        <TeamSection />
        <TechStackSection />
        <AboutCTA />
      </main>

      <Footer />
    </>
  );
};

export default AboutPage;