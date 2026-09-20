import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Heart,
  Mail,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  GithubLogoIcon,
  InstagramLogoIcon,
  LinkedinLogoIcon,
  TwitterLogoIcon,
} from "@phosphor-icons/react";
import Container from "../ui/Container";

// Real app routes only — no dead "#" links in the navigation columns.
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
  {
    icon: GithubLogoIcon,
    label: "GitHub",
    href: "#",
    hoverBg: "hover:bg-black-forest",
  },
  {
    icon: InstagramLogoIcon,
    label: "Instagram",
    href: "#",
    hoverBg:
      "hover:bg-[linear-gradient(45deg,#5851DB,#833AB4,#C13584,#E1306C,#FD1D1D)]",
  },
  {
    icon: LinkedinLogoIcon,
    label: "LinkedIn",
    href: "#",
    hoverBg: "hover:bg-blue-700",
  },
  {
    icon: TwitterLogoIcon,
    label: "Twitter",
    href: "#",
    hoverBg: "hover:bg-sky-500",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: "easeOut" },
  },
};

const FooterLink = ({ link }) => (
  <li>
    <Link
      to={link.to}
      className="group relative inline-flex w-fit items-center gap-2 py-1 text-sm text-cornsilk/65 transition-colors duration-300 hover:text-cornsilk"
    >
      <span className="absolute -left-3 top-1/2 h-1 w-1 -translate-y-1/2 rounded-full bg-copperwood opacity-0 transition-all duration-300 group-hover:-translate-x-0.5 group-hover:opacity-100" />
      <span className="relative">
        {link.label}
        <span className="absolute inset-x-0 bottom-0 h-px scale-x-0 origin-left bg-copperwood transition-transform duration-300 group-hover:scale-x-100" />
      </span>
      <ArrowUpRight
        size={12}
        className="opacity-0 -translate-y-0.5 translate-x-0.5 transition-all duration-300 group-hover:opacity-70 group-hover:translate-x-0 group-hover:translate-y-0"
      />
    </Link>
  </li>
);

const Footer = () => {
  const [email, setEmail] = useState("");
  const [newsletterStatus, setNewsletterStatus] = useState("idle"); // idle | success | error
  const [showTop, setShowTop] = useState(false);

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
    <footer className="relative overflow-hidden bg-[#07130e] text-cornsilk">
      {/* Layered gradient mesh */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-[linear-gradient(145deg,rgba(16,47,32,0.95)_0%,rgba(5,15,10,1)_45%,rgba(9,24,17,1)_100%)]" />
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.35) 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />
        <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-olive-leaf/20 blur-3xl" />
        <div className="absolute -bottom-48 -left-24 h-[28rem] w-[28rem] rounded-full bg-copperwood/20 blur-3xl" />
        <div className="absolute bottom-1/4 right-[12%] h-56 w-56 rounded-full bg-sunlit-clay/10 blur-3xl" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-copperwood/60 to-transparent" />
      </div>

      <Container>
        <motion.div
          className="relative z-10 py-14 md:py-20"
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
        >
          {/* Newsletter feature panel */}
          <motion.div
            variants={itemVariants}
            className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]"
          >
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-white/[0.045] p-6 shadow-2xl backdrop-blur-xl sm:p-8 lg:p-10">
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-olive-leaf/10 blur-2xl" aria-hidden="true" />
              <div className="relative">
                <div className="inline-flex items-center gap-2 rounded-full border border-olive-leaf/30 bg-olive-leaf/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-olive-leaf">
                  <Sparkles size={13} />
                  NutriVision digest
                </div>
                <h3 className="mt-5 max-w-xl text-3xl font-bold leading-tight text-cornsilk sm:text-4xl">
                  Make every bite a{" "}
                  <span className="bg-gradient-to-r from-olive-leaf via-copperwood to-sunlit-clay bg-clip-text text-transparent">
                    smarter choice.
                  </span>
                </h3>
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-cornsilk/60 sm:text-base">
                  Get practical food insights, product updates, and community
                  news delivered to your inbox — no noise, just useful
                  information for a healthier routine.
                </p>

                <ul className="mt-7 space-y-3.5">
                  {[
                    "Smarter scans and product discoveries",
                    "New ingredients and database improvements",
                    "Community updates from the NutriVision team",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-3 text-sm text-cornsilk/70">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-olive-leaf/10">
                        <Check size={12} className="text-cornsilk" />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-olive-leaf/20 via-white/[0.05] to-copperwood/10 p-6 shadow-2xl backdrop-blur-xl sm:p-8 lg:p-10">
              <div className="absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-copperwood/10 blur-3xl" aria-hidden="true" />
              <div className="relative">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-copperwood">
                  <Mail size={14} />
                  Stay in the loop
                </p>
                <h3 className="mt-4 text-2xl font-bold leading-snug text-cornsilk sm:text-3xl">
                  Good food news,
                  <br />
                  <span className="text-cornsilk/70">straight to you.</span>
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-cornsilk/60">
                  Join the newsletter and be first to hear about new features,
                  food data improvements, and healthier ways to explore.
                </p>

                <form onSubmit={handleSubscribe} noValidate className="mt-7">
                  <label htmlFor="footer-email" className="mb-2 block text-xs font-semibold text-cornsilk/70">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail
                      size={17}
                      className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-cornsilk/40"
                    />
                    <input
                      id="footer-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (newsletterStatus !== "idle") setNewsletterStatus("idle");
                      }}
                      aria-label="Email address"
                      aria-invalid={newsletterStatus === "error"}
                      className={`h-14 w-full rounded-2xl border bg-black-forest/60 pl-11 pr-4 text-sm text-cornsilk placeholder-cornsilk/35 outline-none transition-all duration-300 focus:ring-4 ${
                        newsletterStatus === "error"
                          ? "border-bad/70 focus:border-bad focus:bg-bad/[0.04] focus:ring-bad/10"
                          : "border-white/10 focus:border-copperwood focus:bg-white/[0.08] focus:ring-copperwood/10"
                      }`}
                    />
                  </div>
                  <motion.button
                    type="submit"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-olive-leaf to-copperwood px-5 text-sm font-bold text-white shadow-lg shadow-black-forest/30 transition-all duration-300 hover:shadow-xl hover:shadow-copperwood/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cornsilk/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07130e]"
                  >
                    <Send size={17} />
                    Subscribe now
                  </motion.button>
                  <div aria-live="polite" className="min-h-[1.25rem]">
                    {newsletterStatus === "success" && (
                      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-good">
                        <Check size={13} />
                        You&apos;re on the list. Welcome aboard!
                      </p>
                    )}
                    {newsletterStatus === "error" && (
                      <p className="mt-3 text-xs font-medium text-bad">
                        Please enter a valid email address.
                      </p>
                    )}
                  </div>
                </form>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.035] p-3 text-[11px] leading-relaxed text-cornsilk/45">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0 text-olive-leaf" />
                  <span>No spam, ever. We respect your inbox and you can unsubscribe anytime.</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Main footer columns */}
          <motion.div
            variants={itemVariants}
            className="mt-20 grid gap-12 border-t border-white/10 pt-12 lg:grid-cols-12"
          >
            <motion.div variants={itemVariants} className="lg:col-span-4">
              <Link to="/" className="group inline-flex items-center gap-3">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-olive-leaf to-black-forest shadow-lg shadow-olive-leaf/20 transition-all duration-300 group-hover:scale-105 group-hover:shadow-xl group-hover:shadow-copperwood/20">
                  <span className="absolute inset-0 rounded-2xl bg-white/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <img src="/NutriVisionLight.svg" alt="NutriVision" className="h-8 w-8" />
                </span>
                <span className="text-2xl font-bold tracking-wide font-main-headline">
                  Nutri<span className="text-copperwood">Vision</span>
                </span>
              </Link>

              <p className="mt-5 max-w-sm text-sm leading-relaxed text-cornsilk/55">
                An AI-powered food analysis platform helping people understand
                what they eat and make healthier choices — one scan at a time.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-2 text-xs text-cornsilk/50">
                <Heart size={13} className="fill-bad text-bad animate-pulse" />
                Made with care by the NutriVision team
              </div>
            </motion.div>

            <motion.div variants={itemVariants} className="lg:col-span-2">
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-copperwood">
                <span className="h-px w-5 bg-copperwood/60" />
                Navigate
              </div>
              <ul className="mt-6 space-y-1">
                {footerLinks.navigation.map((link) => (
                  <FooterLink key={link.label} link={link} />
                ))}
              </ul>
            </motion.div>

            <motion.div variants={itemVariants} className="lg:col-span-2">
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-copperwood">
                <span className="h-px w-5 bg-copperwood/60" />
                Resources
              </div>
              <ul className="mt-6 space-y-1">
                {footerLinks.resources.map((link) => (
                  <FooterLink key={link.label} link={link} />
                ))}
              </ul>
            </motion.div>

            <motion.div variants={itemVariants} className="lg:col-span-4">
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-copperwood">
                <span className="h-px w-5 bg-copperwood/60" />
                Follow along
              </div>
              <p className="mt-5 max-w-xs text-sm leading-relaxed text-cornsilk/55">
                Join our community and follow the journey toward clearer,
                healthier food decisions.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {socials.map((social) => {
                  const Icon = social.icon;
                  return (
                    <motion.a
                      key={social.label}
                      href={social.href}
                      target={social.href.startsWith("http") ? "_blank" : undefined}
                      rel={social.href.startsWith("http") ? "noopener noreferrer" : undefined}
                      aria-label={social.label}
                      title={social.label}
                      whileHover={{ scale: 1.08, y: -3 }}
                      whileTap={{ scale: 0.94 }}
                      className={`group relative flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-cornsilk/80 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:text-white hover:shadow-lg ${social.hoverBg}`}
                    >
                      <span className="absolute -top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-copperwood opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      <Icon size={20} color="currentColor" />
                    </motion.a>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>

          {/* Bottom bar */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="relative z-10 mt-16 border-t border-white/10 py-6"
          >
            <div className="flex flex-col items-center justify-between gap-4 text-xs text-cornsilk/40 sm:flex-row">
              <p>© {new Date().getFullYear()} NutriVision. All rights reserved.</p>
              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                <Link to="#" className="transition-colors duration-300 hover:text-cornsilk/70">
                  Privacy Policy
                </Link>
                <Link to="#" className="transition-colors duration-300 hover:text-cornsilk/70">
                  Terms
                </Link>
                <Link to="#" className="transition-colors duration-300 hover:text-cornsilk/70">
                  Cookies
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </Container>

      <AnimatePresence>
        {showTop && (
          <motion.button
            key="back-to-top"
            onClick={scrollToTop}
            initial={{ opacity: 0, y: 16, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.85 }}
            transition={{ duration: 0.25 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            className="fixed bottom-6 right-6 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-olive-leaf/95 text-cornsilk shadow-xl shadow-black-forest/40 backdrop-blur-sm transition-colors hover:bg-copperwood focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cornsilk/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#07130e]"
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
