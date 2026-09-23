import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";

/**
 * Single shared layout.
 *
 * Navbar & Footer are mounted ONCE here and never again inside individual
 * pages — so they never re-mount (or re-fetch) when the user switches tabs.
 * Only the page content between them swaps via <Outlet />.
 */
const Layout = () => {
  const { pathname } = useLocation();

  // Scroll back to the top on every route change — the persistent navbar
  // means a tall page would otherwise leave the user mid-scroll.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-porcelain">
      <Navbar />
      {/* Only the content swaps — Navbar & Footer stay mounted for the whole session */}
      <div className="flex-1 pt-16 md:pt-18">
        <Outlet />
      </div>
      <Footer />
    </div>
  );
};

export default Layout;
