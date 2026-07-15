import { Link, NavLink } from "react-router-dom";
import Container from "../ui/Container";
import Button from "../ui/Button";
import { Menu } from "lucide-react";

const Navbar = () => {
  return (
    <header className="fixed top-0 left-0 z-50 w-full bg-black-forest">
      <Container>
        <nav className="flex h-22 items-center justify-between">

          {/* Logo */}
          <Link to="/">
            <h3 className="text-cornsilk font-main-headline">
              NutriVision
            </h3>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden items-center rounded-full bg-olive-leaf px-2 py-2 md:flex">

            <NavLink
              to="/"
              className="rounded-full px-5 py-2 text-sm font-medium text-cornsilk transition hover:bg-copperwood"
            >
              Home
            </NavLink>

            <NavLink
              to="/products"
              className="rounded-full px-5 py-2 text-sm font-medium text-cornsilk transition hover:bg-copperwood"
            >
              Products
            </NavLink>

            <NavLink
              to="/about"
              className="rounded-full px-5 py-2 text-sm font-medium text-cornsilk transition hover:bg-copperwood"
            >
              About
            </NavLink>

          </div>

          {/* Right Side */}
          <div className="hidden md:block">
            <Button>
              Login
            </Button>
          </div>

          {/* Mobile Menu */}
          <button className="text-cornsilk md:hidden">
            <Menu size={28} />
          </button>

        </nav>
      </Container>
    </header>
  );
};

export default Navbar;