import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import Container from "../ui/Container";
import Button from "../ui/Button";
import { Menu, X, LogOut, ShieldCheck, BarChart3, User, ChevronDown, Home, Camera, Package, Dumbbell, Info } from "lucide-react";
import useAuthStore from "../../store/authStore";

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownOpen && !e.target.closest('[data-dropdown]')) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  const isStaff = user && (user.role === "supervisor" || user.role === "administrator");
  const isAdmin = user && user.role === "administrator";

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    setDropdownOpen(false);
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `relative rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200 ${
      isActive
        ? "bg-cornsilk/20 text-cornsilk shadow-sm"
        : "text-cornsilk/70 hover:text-cornsilk hover:bg-white/10"
    }`;

  const mobileLinkClass = ({ isActive }) =>
    `rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
      isActive
        ? "bg-olive-leaf/20 text-cornsilk"
        : "text-cornsilk/70 hover:text-cornsilk hover:bg-white/5"
    }`;

  const roleIcons = {
    supervisor: ShieldCheck,
    administrator: BarChart3,
    user: User,
  };

  return (
    <header
      className={`fixed top-0 left-0 z-50 w-full transition-all duration-500 ${
        scrolled
          ? "bg-black-forest/95 backdrop-blur-xl shadow-xl border-b border-white/10"
          : "bg-black-forest/80 backdrop-blur-lg"
      }`}
    >
      {/* Subtle top accent line */}
      {scrolled && (
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: "100%" }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
          className="h-0.5 bg-gradient-to-r from-olive-leaf via-copperwood to-sunlit-clay"
        />
      )}

      <Container>
        <nav className="flex h-16 md:h-18 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="group flex items-center gap-2.5" aria-label="NutriVision Home">
            <motion.img
              src="/NutriVisionDark1.svg"
              alt="NutriVision"
              className="h-9 w-9 rounded-xl bg-cornsilk p-1.5 shadow-sm ring-1 ring-white/25 drop-shadow-sm"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1, type: "spring", stiffness: 200 }}
              whileHover={{ rotate: [0, -5, 5, 0], scale: 1.1 }}
            />
            <motion.h3
              className="text-cornsilk font-main-headline text-xl md:text-2xl leading-none tracking-tight"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              Nutri<span className="text-copperwood">Vision</span>
            </motion.h3>
          </Link>

          {/* Desktop Navigation - Enhanced glass pill (lg+ only to prevent overlap) */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="hidden items-center rounded-2xl bg-white/5 backdrop-blur-xl border border-white/10 px-2 py-1.5 lg:flex shadow-lg"
          >
            <NavLink to="/" className={linkClass}>
              <span className="flex items-center gap-1.5">
                <Home size={14} />
                Home
              </span>
            </NavLink>
            <NavLink to="/scan" className={linkClass}>
              <span className="flex items-center gap-1.5">
                <Camera size={14} />
                Scan
              </span>
            </NavLink>
            <NavLink to="/products" className={linkClass}>
              <span className="flex items-center gap-1.5">
                <Package size={14} />
                Products
              </span>
            </NavLink>
            <NavLink to="/workout" className={linkClass}>
              <span className="flex items-center gap-1.5">
                <Dumbbell size={14} />
                Workout
              </span>
            </NavLink>
            <NavLink to="/about" className={linkClass}>
              <span className="flex items-center gap-1.5">
                <Info size={14} />
                About
              </span>
            </NavLink>
            {isStaff && (
              <NavLink to="/review" className={linkClass}>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  Review
                </span>
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={linkClass}>
                <span className="flex items-center gap-1.5">
                  <BarChart3 size={14} />
                  Analytics
                </span>
              </NavLink>
            )}
          </motion.div>

          {/* Right Side Actions (lg+ only) */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="hidden items-center gap-3 lg:flex"
          >
            {!user ? (
              <>
                <Link to="/login">
                  <Button variant="secondary" className="text-sm px-5 py-2.5">
                    Login
                  </Button>
                </Link>
                <Link to="/scan">
                  <Button className="text-sm px-6 py-2.5 group">
                    <span className="flex items-center gap-1.5">
                      Scan a Product
                      <motion.span
                        animate={{ x: [0, 3, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      >
                        →
                      </motion.span>
                    </span>
                  </Button>
                </Link>
              </>
            ) : (
              <>
                {isStaff && (
                  <Link
                    to={isAdmin ? "/admin" : "/review"}
                    className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold capitalize text-cornsilk/90 ring-1 ring-white/10 transition-all duration-200 hover:bg-white/20 hover:ring-white/20"
                    title={user.role}
                  >
                    {(() => {
                      const RoleIcon = roleIcons[user.role];
                      return <RoleIcon size={14} />;
                    })()}
                    {user.role}
                  </Link>
                )}

                {/* Profile Dropdown */}
                <div className="relative" data-dropdown>
                  <button
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 ring-1 ring-white/10 transition-all duration-200 hover:bg-white/20 hover:ring-white/20"
                    aria-expanded={dropdownOpen}
                    aria-haspopup="true"
                    aria-label="User menu"
                  >
                    <motion.div
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sunlit-clay to-copperwood text-xs font-bold text-white shadow-lg"
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      {(user.name?.[0] || user.email[0]).toUpperCase()}
                    </motion.div>
                    <span className="max-w-[120px] truncate text-sm font-medium text-cornsilk hidden sm:block">
                      {user.name}
                    </span>
                    <motion.div
                      animate={{ rotate: dropdownOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ChevronDown size={14} className="text-cornsilk/70" />
                    </motion.div>
                  </button>

                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="absolute right-0 mt-3 w-56 rounded-2xl bg-black-forest border border-white/10 shadow-2xl overflow-hidden py-2"
                        role="menu"
                      >
                        <Link
                          to="/profile"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-cornsilk/90 hover:bg-white/5 hover:text-cornsilk transition-colors"
                          role="menuitem"
                        >
                          <User size={18} />
                          Profile
                        </Link>
                        {isStaff && (
                          <Link
                            to={isAdmin ? "/admin" : "/review"}
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-cornsilk/90 hover:bg-white/5 hover:text-cornsilk transition-colors"
                            role="menuitem"
                          >
                            {isAdmin ? <BarChart3 size={18} /> : <ShieldCheck size={18} />}
                            {isAdmin ? "Analytics" : "Review Queue"}
                          </Link>
                        )}
                        <hr className="my-2 border-white/10" />
                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-bad/90 hover:bg-bad/10 hover:text-bad transition-colors"
                          role="menuitem"
                        >
                          <LogOut size={18} />
                          Logout
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </motion.div>

          {/* Mobile: quick actions + menu toggle (lg hidden) */}
          <div className="flex items-center gap-2 lg:hidden">
            {!user ? (
              <Link to="/login">
                <Button variant="secondary" className="text-xs px-4 py-1.5">
                  Login
                </Button>
              </Link>
            ) : (
              <Link
                to="/profile"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sunlit-clay to-copperwood text-xs font-bold text-white shadow-lg"
                title="Profile"
              >
                {(user.name?.[0] || user.email[0]).toUpperCase()}
              </Link>
            )}
            <motion.button
              onClick={() => setMobileOpen(!mobileOpen)}
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              aria-label="Toggle menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-cornsilk transition-colors hover:bg-white/10"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </motion.button>
          </div>
        </nav>

        {/* Mobile Menu with enhanced animation */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
              className="overflow-hidden lg:hidden"
            >
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.1 }}
                className="pb-5 pt-4 border-t border-white/10 flex flex-col gap-1"
              >
                <NavLink
                  to="/"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="flex items-center gap-2">
                    <Home size={18} />
                    Home
                  </span>
                </NavLink>
                <NavLink
                  to="/scan"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="flex items-center gap-2">
                    <Camera size={18} />
                    Scan
                  </span>
                </NavLink>
                <NavLink
                  to="/products"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="flex items-center gap-2">
                    <Package size={18} />
                    Products
                  </span>
                </NavLink>
                <NavLink
                  to="/workout"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="flex items-center gap-2">
                    <Dumbbell size={18} />
                    Workout
                  </span>
                </NavLink>
                <NavLink
                  to="/about"
                  className={mobileLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="flex items-center gap-2">
                    <Info size={18} />
                    About
                  </span>
                </NavLink>
                {isStaff && (
                  <NavLink
                    to="/review"
                    className={mobileLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span className="flex items-center gap-2">
                      <ShieldCheck size={18} />
                      Review Queue
                    </span>
                  </NavLink>
                )}
                {isAdmin && (
                  <NavLink
                    to="/admin"
                    className={mobileLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <span className="flex items-center gap-2">
                      <BarChart3 size={18} />
                      Analytics
                    </span>
                  </NavLink>
                )}
                {!user ? (
                  <div className="flex flex-col gap-2 pt-2">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full text-sm py-3">
                        Login
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <Button className="w-full text-sm py-3">
                        Register
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 pt-2">
                    <Link to="/profile" onClick={() => setMobileOpen(false)}>
                      <Button variant="secondary" className="w-full text-sm py-3">
                        Profile
                      </Button>
                    </Link>
                    <Button className="w-full text-sm py-3" onClick={handleLogout}>
                      Logout
                    </Button>
                  </div>
                )}
                <div className="pt-2">
                  <Link to="/scan" className="block" onClick={() => setMobileOpen(false)}>
                    <Button className="w-full text-sm py-3">
                      Scan a Product
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </header>
  );
};

export default Navbar;