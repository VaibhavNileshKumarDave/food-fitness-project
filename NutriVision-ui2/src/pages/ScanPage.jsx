import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Barcode, Search, Plus, Loader2, Camera, Upload, ArrowRight, X, Trash2, Sparkles } from "lucide-react";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { analyzeByBarcode, analyzeBySearch, autocompleteProducts } from "../services/api";
import { BrowserMultiFormatReader } from "@zxing/library";

const inputClass = "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-3 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const ScanPage = () => {
  const [mode, setMode] = useState("smart"); // "smart" | "barcode" | "search"
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const stored = localStorage.getItem("nutrivision_recent_searches");
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState([]);
  const [autocompleteLoading, setAutocompleteLoading] = useState(false);
  const autocompleteTimeoutRef = useRef(null);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const readerRef = useRef(null);
  const inputRef = useRef(null);

  // Debounced autocomplete search
  useEffect(() => {
    if (autocompleteTimeoutRef.current) clearTimeout(autocompleteTimeoutRef.current);

    autocompleteTimeoutRef.current = setTimeout(async () => {
      if (!value || value.length < 2 || mode === "barcode") {
        setAutocompleteSuggestions([]);
        return;
      }
      setAutocompleteLoading(true);
      try {
        const res = await autocompleteProducts(value);
        setAutocompleteSuggestions(res.data || []);
      } catch {
        setAutocompleteSuggestions([]);
      } finally {
        setAutocompleteLoading(false);
      }
    }, 250);

    return () => {
      if (autocompleteTimeoutRef.current) clearTimeout(autocompleteTimeoutRef.current);
    };
  }, [value, mode]);

  // Save recent searches
  const addRecentSearch = useCallback((query, type) => {
    const newSearch = { query, type, timestamp: Date.now() };
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.query.toLowerCase() !== query.toLowerCase());
      const updated = [newSearch, ...filtered].slice(0, 8);
      localStorage.setItem("nutrivision_recent_searches", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("nutrivision_recent_searches");
  };

  const handleSubmit = useCallback(async (val, forceType) => {
    const trimmed = (val || value).trim();
    if (!trimmed) return;

    setLoading(true);
    setError("");
    setShowSuggestions(false);

    try {
      const searchType = forceType || mode;
      const res = searchType === "barcode"
        ? await analyzeByBarcode(trimmed)
        : await analyzeBySearch(trimmed);

      addRecentSearch(trimmed, searchType);
      navigate(`/products/${res.data._id}`);
    } catch (err) {
      const data = err.response?.data || {};
      if (data.canAddManually) {
        const q = (forceType || mode) === "barcode" ? `?barcode=${encodeURIComponent(trimmed)}` : "";
        navigate(`/add${q}`);
        return;
      }
      setError(data.error || "Something went wrong. Please try again.");
      setLoading(false);
    }
  }, [value, mode, navigate, addRecentSearch]);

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
      await handleSubmit(scannedBarcode, "barcode");
    } catch {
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

    reader.decodeFromVideoDevice(null, videoRef.current, (result) => {
      if (result) {
        const scanned = result.text;
        reader.reset();
        setShowScanner(false);
        setValue(scanned);
        handleSubmit(scanned, "barcode");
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

  // Smart detection: barcode if all digits and 8-14 chars
  const isLikelyBarcode = (str) => /^\d{8,14}$/.test(str.trim());

  // Filter suggestions: combine recent searches + autocomplete from DB
  const recentFiltered = recentSearches
    .filter(s => s.query.toLowerCase().includes(value.toLowerCase()))
    .slice(0, 3);

  const autocompleteFiltered = autocompleteSuggestions
    .filter(s => s.name.toLowerCase().includes(value.toLowerCase()))
    .slice(0, 5);

  // Merge and deduplicate
  const allSuggestions = [
    ...recentFiltered.map(s => ({ ...s, source: "recent" })),
    ...autocompleteFiltered.map(p => ({
      query: p.name,
      type: "search",
      _id: p._id,
      brand: p.brand,
      score: p.scores?.overall,
      imageUrl: p.imageUrl,
      source: "database",
    })),
  ].slice(0, 8);

  return (
    <>
      <main className="min-h-[calc(100vh-4rem)] bg-porcelain pb-20">
        <Container className="max-w-2xl">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <h2 className="text-3xl font-bold text-black-forest">Scan or Search a Product</h2>
            <p className="mt-3 text-olive-leaf/80">
              Enter a barcode number or product name. We'll analyze ingredients and show a full health report.
            </p>
          </motion.div>

          {/* Mode Selector - Clean tabs */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mx-auto mt-8 flex w-fit rounded-full bg-white p-1 shadow-sm ring-1 ring-vanilla-cream"
          >
            <TabButton
              active={mode === "smart"}
              onClick={() => { setMode("smart"); setError(""); setValue(""); }}
              icon={<Sparkles size={16} />}
              label="Smart"
            />
            <TabButton
              active={mode === "barcode"}
              onClick={() => { setMode("barcode"); setError(""); setValue(""); }}
              icon={<Barcode size={16} />}
              label="Barcode"
            />
            <TabButton
              active={mode === "search"}
              onClick={() => { setMode("search"); setError(""); setValue(""); }}
              icon={<Search size={16} />}
              label="Search"
            />
          </motion.div>

          {/* Live Camera Scanner Overlay */}
          {showScanner && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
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
            transition={{ delay: 0.15 }}
            className="mt-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream sm:p-8"
          >
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-black-forest">
                {mode === "smart" ? "Barcode or Product Name" : mode === "barcode" ? "Barcode Number" : "Product Name"}
              </span>
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  inputMode={mode === "barcode" ? "numeric" : "text"}
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder={
                    mode === "smart" ? "e.g. 8901234501234 or Maggi Noodles"
                    : mode === "barcode" ? "e.g. 8901234501234"
                    : "e.g. Maggi 2-Minute Noodles"
                  }
                  className={inputClass}
                  autoFocus
                  autoComplete="off"
                />
                {value && (
                  <button
                    type="button"
                    onClick={() => { setValue(""); setError(""); inputRef.current?.focus(); }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-olive-leaf/50 hover:text-olive-leaf transition-colors"
                    aria-label="Clear input"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>

              {/* Suggestions Dropdown */}
              <AnimatePresence>
                {showSuggestions && allSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute z-10 mt-1 w-full rounded-xl bg-white border border-vanilla-cream shadow-lg overflow-hidden"
                  >
                    {allSuggestions.map((item, index) => (
                      <button
                        key={`${item._id || item.query}-${index}`}
                        type="button"
                        onClick={() => {
                          setValue(item.query);
                          if (item.source === "database" && item._id) {
                            navigate(`/products/${item._id}`);
                          } else {
                            handleSubmit(item.query, item.type);
                          }
                        }}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-black-forest hover:bg-cornsilk/50 transition-colors"
                      >
                        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${item.type === "barcode" ? "bg-copperwood/15 text-copperwood" : item.source === "database" ? "bg-good/15 text-good" : "bg-olive-leaf/15 text-olive-leaf"}`}>
                          {item.type === "barcode" ? <Barcode size={14} /> : <Search size={14} />}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{item.query}</p>
                          {item.brand && (
                            <p className="text-xs text-olive-leaf/60 truncate">{item.brand}</p>
                          )}
                          {item.score !== undefined && (
                            <p className="text-xs text-copperwood/80">Score: {item.score}</p>
                          )}
                          {item.source === "database" && (
                            <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold bg-good/10 text-good">From DB</span>
                          )}
                        </div>
                        {item.imageUrl && (
                          <img src={item.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover ring-1 ring-vanilla-cream" />
                        )}
                      </button>
                    ))}
                    {recentSearches.length > 5 && (
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="flex w-full items-center justify-center gap-2 px-4 py-2 text-xs text-faint hover:text-bad transition-colors border-t border-vanilla-cream"
                      >
                        <Trash2 size={12} /> Clear history
                      </button>
                    )}
                    {autocompleteLoading && (
                      <div className="flex w-full items-center justify-center gap-2 px-4 py-3 text-xs text-faint">
                        <Loader2 size={14} className="animate-spin" /> Searching...
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Smart mode hint */}
              {mode === "smart" && value && !loading && (
                <p className="mt-1.5 text-xs text-olive-leaf/70">
                  {isLikelyBarcode(value)
                    ? "🔍 Detected barcode — will search by barcode"
                    : "🔍 Will search by product name"}
                </p>
              )}
            </label>

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25"
              >
                {error}
              </motion.p>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              className="mt-6 flex w-full items-center justify-center gap-2 bg-olive-leaf py-3 text-base font-bold hover:bg-black-forest disabled:opacity-50"
              disabled={loading || !value.trim()}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Analyzing...
                </>
              ) : (
                <>
                  {mode === "barcode" ? <Barcode size={18} /> : <Search size={18} />}
                  {mode === "barcode" ? "Analyze Barcode" : "Search Product"}
                  <ArrowRight size={18} />
                </>
              )}
            </Button>

            {/* Camera & Gallery Section (Barcode & Smart modes) */}
            {(mode === "barcode" || mode === "smart") && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="mt-6 border-t border-vanilla-cream pt-6"
              >
                <p className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-olive-leaf/60">
                  Or scan with camera
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={startScanner}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sunlit-clay/10 px-4 py-3 text-sm font-bold text-copperwood ring-1 ring-sunlit-clay/40 transition hover:bg-sunlit-clay/20"
                  >
                    <Camera size={18} /> Open Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-olive-leaf/10 px-4 py-3 text-sm font-bold text-olive-leaf ring-1 ring-olive-leaf/30 transition hover:bg-olive-leaf/20"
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
              </motion.div>
            )}

            {/* Quick tips */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="mt-6 p-4 rounded-xl bg-pearl-beige/50"
            >
              <p className="text-xs font-semibold text-olive-leaf/80 mb-2 flex items-center gap-1.5">
                <Sparkles size={14} /> Tips
              </p>
              <ul className="space-y-1 text-xs text-olive-leaf/70">
                <li className="flex gap-2">{"•"} <span>Barcode: 8-14 digits (EAN-13, UPC, EAN-8)</span></li>
                <li className="flex gap-2">{"•"} <span>Search: Product name, brand, or keywords</span></li>
                <li className="flex gap-2">{"•"} <span>Smart mode auto-detects barcode vs name</span></li>
                <li className="flex gap-2">{"•"} <span>Camera scan works best in good lighting</span></li>
              </ul>
            </motion.div>
          </motion.form>

          {/* Recent Searches (when input empty) */}
          {!value && recentSearches.length > 0 && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-8"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-black-forest">Recent Searches</h3>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  className="text-xs text-faint hover:text-bad transition-colors"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.slice(0, 6).map((item, index) => (
                  <motion.button
                    key={`${item.query}-${index}`}
                    type="button"
                    onClick={() => {
                      setValue(item.query);
                      handleSubmit(item.query, item.type);
                    }}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05 }}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      item.type === "barcode"
                        ? "bg-copperwood/15 text-copperwood hover:bg-copperwood/25"
                        : "bg-olive-leaf/15 text-olive-leaf hover:bg-olive-leaf/25"
                    }`}
                  >
                    {item.type === "barcode" ? <Barcode size={12} /> : <Search size={12} />}
                    <span className="truncate max-w-[120px]">{item.query}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Manual fallback */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 text-center"
          >
            <p className="text-sm text-olive-leaf/70">Can't find your product?</p>
            <Link
              to="/add"
              className="mt-2 inline-flex items-center gap-2 rounded-full bg-pearl-beige px-5 py-2.5 text-sm font-bold text-olive-leaf transition hover:bg-sunlit-clay hover:text-white"
            >
              <Plus size={16} /> Add it manually
            </Link>
          </motion.div>
        </Container>
      </main>
    </>
  );
};

const TabButton = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-bold transition-all duration-200 ${
      active
        ? "bg-olive-leaf text-white shadow-md"
        : "text-black-forest/60 hover:bg-cornsilk hover:text-black-forest"
    }`}
  >
    {icon}
    {label}
  </button>
);

export default ScanPage;