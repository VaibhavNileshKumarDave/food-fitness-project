import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Barcode, Search, Plus, Loader2, Camera, Upload, ArrowRight, X } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { analyzeByBarcode, analyzeBySearch } from "../services/api";
import { BrowserMultiFormatReader } from "@zxing/library";

const inputClass = "w-full rounded-xl border border-[#e4e2c7] bg-[#fefae0]/30 px-4 py-3 text-[#283618] placeholder:text-[#606c38]/40 outline-none transition focus:border-[#dda15e] focus:ring-2 focus:ring-[#dda15e]/30";

const ScanPage = () => {
  const [tab, setTab] = useState("barcode");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const readerRef = useRef(null);

  const handleSubmit = useCallback(async (val) => {
    const trimmed = (val || value).trim();
    if (!trimmed) return;

    setLoading(true);
    setError("");

    try {
      const res =
        tab === "barcode"
          ? await analyzeByBarcode(trimmed)
          : await analyzeBySearch(trimmed);

      navigate(`/products/${res.data._id}`);
    } catch (err) {
      const data = err.response?.data || {};
      if (data.canAddManually) {
        const q = tab === "barcode" ? `?barcode=${encodeURIComponent(trimmed)}` : "";
        navigate(`/add${q}`);
        return;
      }
      setError(data.error || "Something went wrong. Please try again.");
      setLoading(false);
    }
  }, [value, tab, navigate]);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    handleSubmit(value);
  };

  // Handle Upload Image barcode scanning
  const handleImageScan = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError("");

    try {
      const reader = new BrowserMultiFormatReader();
      const img = URL.createObjectURL(file);
      const result = await reader.decodeFromImageUrl(img);
      URL.revokeObjectURL(img);
      const scannedBarcode = result.text;
      setValue(scannedBarcode);
      await handleSubmit(scannedBarcode);
    } catch (err) {
      setError("Could not read barcode from image. Please try typing it manually.");
      setLoading(false);
    }
  };

  // Start live camera barcode scanner
  const startScanner = async () => {
    setShowScanner(true);
    setError("");
  };

  useEffect(() => {
    if (!showScanner) return;

    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    reader.decodeFromVideoDevice(null, videoRef.current, (result, err) => {
      if (result) {
        const scanned = result.text;
        reader.reset();
        setShowScanner(false);
        setValue(scanned);
        handleSubmit(scanned);
      }
    });

    return () => {
      reader.reset();
    };
  }, [showScanner, handleSubmit]);

  const stopScanner = () => {
    if (readerRef.current) {
      readerRef.current.reset();
    }
    setShowScanner(false);
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f4f4f0] pt-28 pb-20">
        <Container className="max-w-2xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold text-[#283618]">Scan or Search a Product</h2>
            <p className="mt-3 text-[#606c38]/80">
              Enter a barcode or product name. We'll analyze the ingredients and show you a full health report.
            </p>
          </motion.div>

          {/* Tabs */}
          <div className="mx-auto mt-8 flex w-fit rounded-full bg-white p-1 shadow-sm ring-1 ring-[#e4e2c7]">
            <TabButton
              active={tab === "barcode"}
              onClick={() => { setTab("barcode"); setError(""); }}
              icon={<Barcode size={16} />}
              label="Barcode"
            />
            <TabButton
              active={tab === "search"}
              onClick={() => { setTab("search"); setError(""); }}
              icon={<Search size={16} />}
              label="Search"
            />
          </div>

          {/* Live Camera Scanner Overlay */}
          {showScanner && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-8 overflow-hidden rounded-3xl bg-black shadow-sm"
            >
              <div className="relative">
                <video
                  ref={videoRef}
                  className="h-full max-h-[400px] w-full object-cover"
                  autoPlay
                  playsInline
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-48 w-64 rounded-2xl border-2 border-white/60" />
                </div>
                <button
                  type="button"
                  onClick={stopScanner}
                  className="pointer-events-auto absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/70"
                >
                  <X size={20} />
                </button>
                <p className="pointer-events-none absolute bottom-4 left-0 right-0 text-center text-sm text-white/80">
                  Point your camera at a barcode
                </p>
              </div>
            </motion.div>
          )}

          {/* Form */}
          <motion.form
            onSubmit={handleFormSubmit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e4e2c7] sm:p-8"
          >
            {tab === "barcode" ? (
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#283618]">Barcode Number</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g. 8901234501234"
                  className={inputClass}
                  autoFocus
                />
              </label>
            ) : (
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-[#283618]">Product Name</span>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g. Maggi 2-Minute Noodles"
                  className={inputClass}
                  autoFocus
                />
              </label>
            )}

            {error && (
              <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 ring-1 ring-red-200">
                {error}
              </p>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 bg-[#606c38] py-3 text-base font-bold hover:bg-[#283618] disabled:opacity-50"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Analyzing...
                </>
              ) : (
                <>
                  {tab === "barcode" ? <Barcode size={18} /> : <Search size={18} />}
                  {tab === "barcode" ? "Analyze Barcode" : "Search Product"}
                  <ArrowRight size={18} />
                </>
              )}
            </Button>

            {/* Camera & Gallery Section (Only for Barcode Tab) */}
            {tab === "barcode" && (
              <div className="mt-6 border-t border-[#e4e2c7] pt-6">
                <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-[#606c38]/60">
                  Or scan with camera
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={startScanner}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#dda15e]/10 px-4 py-3 text-sm font-bold text-[#bc6c25] ring-1 ring-[#dda15e]/40 transition hover:bg-[#dda15e]/20"
                  >
                    <Camera size={18} /> Open Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#606c38]/10 px-4 py-3 text-sm font-bold text-[#606c38] ring-1 ring-[#606c38]/30 transition hover:bg-[#606c38]/20"
                  >
                    <Upload size={18} /> Upload Image
                  </button>
                </div>

                {/* Hidden Input for Upload */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageScan}
                />
              </div>
            )}
          </motion.form>

          {/* Manual fallback */}
          <div className="mt-8 text-center">
            <p className="text-sm text-[#606c38]/70">Can't find your product?</p>
            <Link
              to="/add"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-[#f6e4c0] px-5 py-2.5 text-sm font-bold text-[#606c38] transition hover:bg-[#dda15e] hover:text-white"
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
    className={`flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold transition-all ${
      active
        ? "bg-[#606c38] text-white shadow-md"
        : "text-[#283618]/60 hover:bg-[#fefae0] hover:text-[#283618]"
    }`}
  >
    {icon}
    {label}
  </button>
);

export default ScanPage;
