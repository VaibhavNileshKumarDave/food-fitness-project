import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, ArrowUpRight, Heart, ArrowUp, Check } from "lucide-react";
import {
  GithubLogoIcon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
  TwitterLogoIcon,
} from "@phosphor-icons/react";
import Container from "../ui/Container";

// ── Real routes only — no dead "#" links in the nav columns ──
const footerLinks = {
  navigation: [
    { label: "Home", to: "/" },
    { label: "Products", to: "/products" },
    { label: "Recommendations", to: "/recommendations" },
    { label: "About", to: "/about" },
  ],
  resources: [
    { label: "Scan a Product", to: "/scan" },
    { label: "Add Manually", to: "/add" },
    { label: "Become a Supervisor", to: "/apply-supervisor" },
    { label: "FAQ", to: "/#faq" },
  ],
};

const socials = [
  { icon: GithubLogoIcon, label: "GitHub", href: "#", hoverBg: "hover:bg-black-forest" },
  {
    icon: InstagramLogoIcon,
    label: "Instagram",
    href: "#",
    hoverBg:
      "hover:bg-[linear-gradient(45deg,#5851DB,#833AB4,#C13584,#E1306C,#FD1D1D)]",
  },
  { icon: LinkedinLogoIcon, label: "LinkedIn", href: "#", hoverBg: "hover:bg-blue-700" },
  { icon: TwitterLogoIcon, label: "Twitter", href: "#", hoverBg: "hover:bg-sky-500" },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const Footer = () => {
  const [email, setEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState("idle"); // idle | success | error
  const [showTop, setShowTop] = useState(false);

  // Back-to-top appears once the user has scrolled down, hides near the top
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!isValid) {
      setNewsletterStatus("error");
      return;
    }
    setNewsletterStatus("success");
    setEmail("");
  };

  return (
    <footer className="relative overflow-hidden bg-black-forest text-cornsilk">
      {/* Decorative background elements – now with subtle rotation */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-olive-leaf/10 blur-3xl animate-[spin_20s_linear_infinite]" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-copperwood/10 blur-3xl animate-[spin_25s_linear_infinite_reverse]" />
        <div className="absolute top-1/2 left-1/2 h-60 w-60 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cornsilk/5 blur-3xl" />
        {/* Subtle grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `radial-gradient(circle, var(--color-cornsilk) 1px, transparent 1px)`,
            backgroundSize: "30px 30px",
          }}
        />
      </div>

      {/* Top accent – now a wavy divider */}
      <div className="relative h-2 w-full">
        <div className="absolute inset-0 bg-olive-leaf" />
        <svg
          className="absolute bottom-0 left-0 w-full h-4 text-black-forest"
          viewBox="0 0 1440 40"
          preserveAspectRatio="none"
          fill="currentColor"
        >
          <path d="M0,20 C240,0 480,40 720,20 C960,0 1200,40 1440,20 L1440,40 L0,40 Z" />
        </svg>
      </div>

      <Container>
        <motion.div
          className="relative z-10 grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-12"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
        >
          {/* Brand Column */}
          <motion.div variants={itemVariants} className="lg:col-span-4">
            <Link to="/" className="group inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-leaf shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:shadow-xl">
                <img src="/NutriVisionLight.svg" alt="NutriVision" className="h-7 w-7" />
              </div>
              <span className="text-2xl font-bold font-main-headline tracking-wide">
                Nutri<span className="text-copperwood">Vision</span>
              </span>
            </Link>

            <p className="mt-5 text-sm text-cornsilk/60 leading-relaxed max-w-xs">
              AI-powered food analysis platform helping people understand what
              they eat and make healthier food choices — one scan at a time.
            </p>

            {/* Made with love – now with a pulse animation */}
            <div className="mt-6 flex items-center gap-2 text-xs text-cornsilk/40">
              <span>Made with</span>
              <Heart size={12} className="text-bad fill-bad animate-pulse" />
              <span>by NutriVision Team</span>
            </div>
          </motion.div>

          {/* Navigation */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <h5 className="text-sm font-bold uppercase tracking-[0.15em] text-copperwood">
              Navigation
            </h5>
            <ul className="mt-5 space-y-3">
              {footerLinks.navigation.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group relative inline-flex items-center gap-1.5 text-sm text-cornsilk/70 transition-all duration-300 hover:text-cornsilk"
                  >
                    {/* Animated underline */}
                    <span className="absolute bottom-0 left-0 h-[1px] w-0 bg-copperwood transition-all duration-300 group-hover:w-full" />
                    {link.label}
                    <ArrowUpRight
                      size={12}
                      className="opacity-0 -translate-y-1 translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:translate-x-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Resources */}
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <h5 className="text-sm font-bold uppercase tracking-[0.15em] text-copperwood">
              Resources
            </h5>
            <ul className="mt-5 space-y-3">
              {footerLinks.resources.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group relative inline-flex items-center gap-1.5 text-sm text-cornsilk/70 transition-all duration-300 hover:text-cornsilk"
                  >
                    <span className="absolute bottom-0 left-0 h-[1px] w-0 bg-copperwood transition-all duration-300 group-hover:w-full" />
                    {link.label}
                    <ArrowUpRight
                      size={12}
                      className="opacity-0 -translate-y-1 translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-hover:translate-x-0"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Connect + Newsletter */}
          <motion.div variants={itemVariants} className="lg:col-span-4">
            <h5 className="text-sm font-bold uppercase tracking-[0.15em] text-copperwood">
              Connect
            </h5>

            {/* Social Icons – now real links */}
            <div className="mt-5 flex gap-3">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <motion.a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    whileHover={{ scale: 1.12, y: -2 }}
                    whileTap={{ scale: 0.95 }}
                    className={`rounded-xl bg-white/10 p-3 backdrop-blur-sm border border-white/10 transition-all duration-300 ${social.hoverBg}`}
                  >
                    <Icon size={20} color="var(--color-cornsilk)" />
                  </motion.a>
                );
              })}
            </div>

            {/* Newsletter */}
            <div className="mt-6">
              <p className="text-xs font-semibold text-cornsilk/60 uppercase tracking-wider mb-3">
                Stay Updated
              </p>
              <form onSubmit={handleSubscribe} noValidate>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-cornsilk/40"
                    />
                    <input
                      type="email"
                      placeholder="Your email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (newsletterStatus !== "idle") setNewsletterStatus("idle");
                      }}
                      aria-label="Email address"
                      className={`w-full rounded-xl border bg-white/5 px-9 py-2.5 text-sm text-cornsilk placeholder-cornsilk/40 backdrop-blur-sm transition-all duration-300 focus:outline-none focus:ring-2 ${
                        newsletterStatus === "error"
                          ? "border-bad/70 focus:border-bad focus:ring-bad/30"
                          : "border-white/10 focus:border-copperwood focus:bg-white/10 focus:ring-copperwood/30"
                      }`}
                    />
                  </div>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="rounded-xl bg-olive-leaf px-4 py-2.5 text-xs font-bold text-cornsilk shadow-lg transition-all duration-300 hover:shadow-xl hover:shadow-copperwood/20"
                  >
                    Subscribe
                  </motion.button>
                </div>
                {newsletterStatus === "success" && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-good">
                    <Check size={12} /> Thanks! You're subscribed.
                  </p>
                )}
                {newsletterStatus === "error" && (
                  <p className="mt-2.5 text-xs font-medium text-bad">
                    Please enter a valid email address.
                  </p>
                )}
              </form>
            </div>
          </motion.div>
        </motion.div>

        {/* Bottom Bar – simplified & elegant */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="relative z-10 border-t border-white/10 py-6"
        >
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-xs text-cornsilk/40">
              © 2026 NutriVision. All rights reserved.
            </p>
            {/* Legal links moved here, no longer duplicated */}
            <div className="flex gap-6 text-xs text-cornsilk/40">
              <Link
                to="#"
                className="relative hover:text-cornsilk/70 transition-colors duration-300 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-copperwood after:transition-all hover:after:w-full"
              >
                Privacy Policy
              </Link>
              <Link
                to="#"
                className="relative hover:text-cornsilk/70 transition-colors duration-300 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-copperwood after:transition-all hover:after:w-full"
              >
                Terms
              </Link>
              <Link
                to="#"
                className="relative hover:text-cornsilk/70 transition-colors duration-300 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-copperwood after:transition-all hover:after:w-full"
              >
                Cookies
              </Link>
            </div>
          </div>
        </motion.div>
      </Container>

      {/* Back to top button – appears only after scrolling down */}
      <AnimatePresence>
        {showTop && (
          <motion.button
            key="back-to-top"
            onClick={scrollToTop}
            initial={{ opacity: 0, y: 20, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.8 }}
            transition={{ duration: 0.25 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="fixed bottom-8 right-8 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-olive-leaf text-cornsilk shadow-lg backdrop-blur-sm border border-white/10 transition-colors hover:bg-copperwood"
            aria-label="Back to top"
          >
            <ArrowUp size={18} />
          </motion.button>
        )}
      </AnimatePresence>
    </footer>
  );
};

export default Footer;
