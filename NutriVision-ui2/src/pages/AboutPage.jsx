import AboutHero from "../components/about/AboutHero";
import SolutionSection from "../components/about/SolutionSection";
import TechStackSection from "../components/about/TechStackSection";
import AboutCTA from "../components/about/AboutCTA";
import TeamSection from "../components/about/TeamSection";

const AboutPage = () => {
  return (
    <>

      <main className="bg-porcelain">
        <AboutHero />
        <SolutionSection />
        <TeamSection />
        <TechStackSection />
        <AboutCTA />
      </main>
    </>
  );
};

export default AboutPage;