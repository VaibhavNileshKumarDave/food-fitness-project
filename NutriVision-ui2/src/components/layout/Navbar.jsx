import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Container from "../ui/Container";
import Button from "../ui/Button";
import { Menu, X } from "lucide-react";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const containerRef = useRef(null);

  useEffect(() => {
    // Window-level scroll (snap now lives on <html>)
    const snapContainer = document.querySelector(".snap-container");
    const target = snapContainer || window;

    const handleScroll = () => {
      const scrollY = snapContainer ? snapContainer.scrollTop : window.scrollY;
      setScrolled(scrollY > 30);
    };

    target.addEventListener("scroll", handleScroll, { passive: true });
    return () => target.removeEventListener("scroll", handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  const linkClass = ({ isActive }) =>
    `relative rounded-full px-5 py-1.5 text-sm font-medium transition-all duration-300 ${
      isActive
        ? "bg-cornsilk/20 text-cornsilk shadow-sm"
        : "text-cornsilk/80 hover:text-cornsilk hover:bg-white/10"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `rounded-xl px-4 py-3 text-sm font-medium transition-all duration-300 ${
      isActive
        ? "bg-olive-leaf/20 text-cornsilk"
        : "text-cornsilk/70 hover:text-cornsilk hover:bg-white/5"
    }`;

  return (
    <header
      className={`fixed top-0 left-0 z-50 w-full transition-all duration-500 ${
        scrolled
          ? "bg-black-forest/90 backdrop-blur-xl shadow-lg"
          : "bg-black-forest"
      }`}
    >
      <Container>
        <nav className="flex h-14 md:h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="group flex items-center gap-2">
            <motion.img
              src="/NutriVisionLight.svg"
              alt="NutriVision"
              className="h-8 w-8"
              whileHover={{ rotate: 15, scale: 1.1 }}
            />
            <h3 className="text-cornsilk font-main-headline text-xl md:text-2xl leading-none">
              Nutri<span className="text-copperwood">Vision</span>
            </h3>
          </Link>

          {/* Desktop Navigation - Glass pill */}
          <div className="hidden items-center rounded-full bg-white/10 backdrop-blur-sm border border-white/10 px-1.5 py-1.5 md:flex">
            <NavLink to="/" className={linkClass}>
              Home
            </NavLink>
            <NavLink to="/scan" className={linkClass}>
              Scan
            </NavLink>
            <NavLink to="/products" className={linkClass}>
              Products
            </NavLink>
            <NavLink to="/about" className={linkClass}>
              About
            </NavLink>
          </div>

          {/* Right Side */}
          <div className="hidden items-center gap-2 md:flex">
            <Link to="/recommendations">
              <Button variant="secondary" className="text-xs px-4 py-2">Guest</Button>
            </Link>
            <Link to="/scan">
              <Button className="text-xs px-5 py-2">Scan a Product</Button>
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <motion.button
            className="text-cornsilk md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            whileTap={{ scale: 0.9 }}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </motion.button>
        </nav>

        {/* Mobile Menu with framer-motion */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="overflow-hidden md:hidden"
            >
              <div className="pb-5 pt-3 border-t border-white/10 flex flex-col gap-2">
                <NavLink to="/" className={mobileLinkClass}>
                  Home
                </NavLink>
                <NavLink to="/scan" className={mobileLinkClass}>
                  Scan
                </NavLink>
                <NavLink to="/products" className={mobileLinkClass}>
                  Products
                </NavLink>
                <NavLink to="/about" className={mobileLinkClass}>
                  About
                </NavLink>
                <NavLink to="/recommendations" className={mobileLinkClass}>
                  Recommendations
                </NavLink>
                <div className="pt-2">
                  <Link to="/scan" className="block">
                    <Button className="w-full text-sm">
                      Scan a Product
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </header>
  );
};

export default Navbar;
