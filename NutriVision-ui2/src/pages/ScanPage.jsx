import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Barcode, Search, Plus, Loader2, Camera } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { analyzeByBarcode, analyzeBySearch } from "../services/api";

const ScanPage = () => {
  const [tab, setTab] = useState("barcode");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!value.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res =
        tab === "barcode"
          ? await analyzeByBarcode(value.trim())
          : await analyzeBySearch(value.trim());

      // Success → go to the product detail page
      navigate(`/products/${res.data._id}`);
    } catch (err) {
      const data = err.response?.data || {};
      // 404 with canAddManually → offer the manual form (prefill barcode)
      if (data.canAddManually) {
        const q = tab === "barcode" ? `?barcode=${encodeURIComponent(value.trim())}` : "";
        navigate(`/add${q}`);
        return;
      }
      setError(data.error || "Something went wrong. Please try again.");
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-cornsilk pt-28 pb-20">
        <Container className="max-w-2xl">
          <div className="text-center">
            <h2>Scan or Search a Product</h2>
            <p className="mt-3 text-gray-600">
              Enter a barcode or product name. We'll analyze the ingredients and
              show you a full health report.
            </p>
          </div>

          {/* Tabs */}
          <div className="mx-auto mt-8 flex w-fit rounded-full bg-white/70 p-1 ring-1 ring-vanilla-cream">
            <TabButton
              active={tab === "barcode"}
              onClick={() => setTab("barcode")}
              icon={<Barcode size={16} />}
              label="Barcode"
            />
            <TabButton
              active={tab === "search"}
              onClick={() => setTab("search")}
              icon={<Search size={16} />}
              label="Search"
            />
          </div>

          {/* Form */}
          <motion.form
            onSubmit={handleSubmit}
            className="mt-8 rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-vanilla-cream backdrop-blur-sm sm:p-8"
          >
            {tab === "barcode" ? (
              <label className="block">
                <span className="mb-2 block">Barcode</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g. 8901234501234"
                  className="w-full"
                  autoFocus
                />
              </label>
            ) : (
              <label className="block">
                <span className="mb-2 block">Product name</span>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g. Maggi 2-Minute Noodles"
                  className="w-full"
                  autoFocus
                />
              </label>
            )}

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button type="submit" className="flex-1" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Analyzing…
                  </>
                ) : (
                  <>
                    {tab === "barcode" ? <Barcode size={16} /> : <Search size={16} />}
                    {tab === "barcode" ? "Scan Barcode" : "Search Product"}
                  </>
                )}
              </Button>
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500">
              <Camera size={15} />
              <span>
                Camera scanning can be added later — type or paste the barcode for now.
              </span>
            </div>
          </motion.form>

          {/* Manual fallback */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">Can't find your product?</p>
            <Link
              to="/add"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-olive-leaf/10 px-5 py-2 text-sm font-semibold text-olive-leaf transition hover:bg-olive-leaf/20"
            >
              <Plus size={16} /> Add it manually
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
};

const TabButton = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition ${
      active ? "bg-olive-leaf text-cornsilk shadow" : "text-black-forest/70 hover:text-black-forest"
    }`}
  >
    {icon}
    {label}
  </button>
);

export default ScanPage;
