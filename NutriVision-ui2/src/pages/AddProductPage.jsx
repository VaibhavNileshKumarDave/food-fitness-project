import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, ImagePlus, X, ArrowLeft, Sparkles } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { addManualProduct, compressImage } from "../services/api";

// Common input class for consistency
const inputClass = "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const AddProductPage = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    barcode: params.get("barcode") || "",
    productName: "",
    brand: "",
    category: "",
    servingSize: "",
    imageUrl: "",
    allergens: "",
    novaGroup: "",
    nutriscoreGrade: "",
    ingredientsText: "",
  });
  const [imageBase64, setImageBase64] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const b64 = await compressImage(file, 800);
    setImageBase64(b64);
    setImagePreview(b64);
    if (!form.imageUrl) setForm((f) => ({ ...f, imageUrl: b64 }));
  };

  const removeImage = () => {
    setImageBase64("");
    setImagePreview("");
    setForm((f) => ({ ...f, imageUrl: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.productName.trim()) {
      setError("Product name is required.");
      return;
    }
    if (!form.ingredientsText.trim() && !imageBase64) {
      setError("Add ingredients by typing them or uploading a photo.");
      return;
    }

    setLoading(true);

    const payload = {
      barcode: form.barcode.trim() || undefined,
      productName: form.productName.trim(),
      brand: form.brand.trim() || undefined,
      category: form.category.trim() || undefined,
      servingSize: form.servingSize.trim() || undefined,
      imageUrl: form.imageUrl.trim() || undefined,
      allergens: form.allergens
        ? form.allergens.split(",").map((a) => a.trim()).filter(Boolean)
        : undefined,
      novaGroup: form.novaGroup ? Number(form.novaGroup) : undefined,
      nutriscoreGrade: form.nutriscoreGrade.trim() || undefined,
      ingredientsText: form.ingredientsText.trim() || undefined,
      imageBase64: imageBase64 || undefined,
      source: imageBase64 && !form.ingredientsText.trim() ? "manual_ocr" : "manual_text",
    };

    try {
      const res = await addManualProduct(payload);
      navigate(`/products/${res.data._id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save product.");
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-porcelain pt-28 pb-20">
        <Container className="max-w-3xl">
          <Link
            to="/scan"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-olive-leaf transition hover:text-copperwood"
          >
            <ArrowLeft size={16} /> Back to scan
          </Link>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-olive-leaf p-2 text-white">
              <Sparkles size={24} />
            </div>
            <h2 className="text-3xl font-bold text-black-forest">Add a Product Manually</h2>
          </div>
          
          <p className="mt-3 text-olive-leaf/80">
            Fill in the details. Add ingredients by typing them or by uploading a
            photo — we'll run OCR and analyze them for you.
          </p>

          <motion.form
            onSubmit={handleSubmit}
            className="mt-8 space-y-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream sm:p-8"
          >
            {/* Basic Info Grid */}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Product name *">
                <input className={inputClass} value={form.productName} onChange={set("productName")} placeholder="e.g. Homemade Granola" />
              </Field>
              <Field label="Barcode">
                <input className={inputClass} value={form.barcode} onChange={set("barcode")} placeholder="optional" />
              </Field>
              <Field label="Brand">
                <input className={inputClass} value={form.brand} onChange={set("brand")} placeholder="optional" />
              </Field>
              <Field label="Category">
                <input className={inputClass} value={form.category} onChange={set("category")} placeholder="e.g. Biscuits" />
              </Field>
              <Field label="Serving size">
                <input className={inputClass} value={form.servingSize} onChange={set("servingSize")} placeholder="e.g. 100g" />
              </Field>
              <Field label="Image URL">
                <input className={inputClass} value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://…" />
              </Field>
              <Field label="Allergens (comma separated)">
                <input className={inputClass} value={form.allergens} onChange={set("allergens")} placeholder="gluten, milk" />
              </Field>
              <Field label="NOVA group">
                <select className={inputClass} value={form.novaGroup} onChange={set("novaGroup")}>
                  <option value="">Unknown</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>Group {n}</option>
                  ))}
                </select>
              </Field>
              <Field label="Nutri-Score grade">
                <select className={inputClass} value={form.nutriscoreGrade} onChange={set("nutriscoreGrade")}>
                  <option value="">Unknown</option>
                  {["a", "b", "c", "d", "e"].map((g) => (
                    <option key={g} value={g}>{g.toUpperCase()}</option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Ingredients Section */}
            <div className="border-t border-vanilla-cream pt-6">
              <span className="mb-2 block text-sm font-semibold text-black-forest">
                Ingredients *
              </span>
              <textarea
                value={form.ingredientsText}
                onChange={set("ingredientsText")}
                rows={4}
                placeholder="Type ingredients separated by commas, OR upload a photo below."
                className={`${inputClass} resize-none`}
              />

              {/* Photo upload UI */}
              <div className="mt-4">
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="preview"
                      className="h-40 rounded-2xl object-contain ring-1 ring-vanilla-cream bg-cornsilk"
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-copperwood text-white shadow-md transition hover:bg-bad"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <label className="flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-olive-leaf/10 px-4 py-2.5 text-sm font-semibold text-olive-leaf transition hover:bg-olive-leaf/20">
                    <ImagePlus size={18} /> Upload ingredient photo (OCR)
                    <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
                  </label>
                )}
                <p className="mt-2 text-xs text-olive-leaf/60">
                  We'll extract the text from the photo and analyze it automatically.
                </p>
              </div>
            </div>

            {/* Error & Submit */}
            {error && (
              <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25">
                {error}
              </p>
            )}

            <Button 
              type="submit" 
              className="w-full bg-olive-leaf py-3 text-base font-bold hover:bg-black-forest disabled:opacity-50" 
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Analyzing & saving…
                </>
              ) : (
                "Submit & Analyze"
              )}
            </Button>
          </motion.form>
        </Container>
      </main>
      <Footer />
    </>
  );
};

const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-medium text-black-forest">{label}</span>
    {children}
  </label>
);

export default AddProductPage;
