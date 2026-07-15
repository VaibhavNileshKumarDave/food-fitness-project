import { Link } from "react-router-dom";
import Container from "../ui/Container";
import { House } from "lucide-react";
import {GithubLogoIcon, InstagramLogoIcon,LinkedinLogoIcon, TwitterLogoIcon} from "@phosphor-icons/react";


const Footer = () => {
  return (
    <footer className="bg-black-forest text-cornsilk">

      <Container>

        <div className="grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">

          {/* Logo */}

          <div>

            <h3 className="font-main-headline">
              NutriVision
            </h3>

            <p className="mt-5 text-sm opacity-70 leading-7">
              AI-powered food analysis platform helping
              people understand what they eat and make
              healthier food choices.
            </p>

          </div>

          {/* Navigation */}

          <div>

            <h5>Navigation</h5>

            <ul className="mt-5 space-y-3">

              <li>
                <Link to="/">Home</Link>
              </li>

              <li>
                <Link to="/products">Products</Link>
              </li>

              <li>
                <Link to="/about">About</Link>
              </li>

            </ul>

          </div>

          {/* Resources */}

          <div>

            <h5>Resources</h5>

            <ul className="mt-5 space-y-3">

              <li>Privacy Policy</li>

              <li>Terms & Conditions</li>

              <li>Support</li>

            </ul>

          </div>

          {/* Social */}

          <div>

            <h5>Connect</h5>

            <div className="mt-5 flex gap-4">

              <button className="rounded-full bg-olive-leaf p-3  transition">
                <GithubLogoIcon size={32} color="#FEFAE0" />
              </button>

              <button className="rounded-full bg-olive-leaf p-3 hover:bg-[linear-gradient(45deg,#5851DB,#833AB4,#C13584,#E1306C,#FD1D1D,#FFDC80)] transition">
              <InstagramLogoIcon size={32} color="#FEFAE0" />

              </button>

              <button className="rounded-full bg-olive-leaf p-3 hover:bg-copperwood transition">

              <LinkedinLogoIcon size={32} color="#FEFAE0" />
              </button>

              <button className="rounded-full bg-olive-leaf p-3 hover:bg-copperwood transition">
              <TwitterLogoIcon size={32} color="#FEFAE0" />

              </button>

            </div>

          </div>

        </div>

        <div className="border-t border-olive-leaf py-6 text-center text-sm opacity-70">

          © 2026 NutriVision. All Rights Reserved.

        </div>

      </Container>

    </footer>
  );
};

export default Footer;