import { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, ImagePlus, X, ArrowLeft } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { addManualProduct, fileToBase64 } from "../services/api";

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
    const b64 = await fileToBase64(file);
    setImageBase64(b64);
    setImagePreview(b64);
    // also use the photo as the product image if no URL given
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
      <main className="min-h-screen bg-cornsilk pt-28 pb-20">
        <Container className="max-w-3xl">
          <Link
            to="/scan"
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-olive-leaf hover:underline"
          >
            <ArrowLeft size={16} /> Back to scan
          </Link>

          <h2>Add a Product Manually</h2>
          <p className="mt-3 text-gray-600">
            Fill in the details. Add ingredients by typing them or by uploading a
            photo — we'll run OCR and analyze them for you.
          </p>

          <motion.form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6 rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-vanilla-cream backdrop-blur-sm sm:p-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name *">
                <input value={form.productName} onChange={set("productName")} placeholder="e.g. Homemade Granola" />
              </Field>
              <Field label="Barcode">
                <input value={form.barcode} onChange={set("barcode")} placeholder="optional" />
              </Field>
              <Field label="Brand">
                <input value={form.brand} onChange={set("brand")} placeholder="optional" />
              </Field>
              <Field label="Category">
                <input value={form.category} onChange={set("category")} placeholder="e.g. Biscuits" />
              </Field>
              <Field label="Serving size">
                <input value={form.servingSize} onChange={set("servingSize")} placeholder="e.g. 100g" />
              </Field>
              <Field label="Image URL">
                <input value={form.imageUrl} onChange={set("imageUrl")} placeholder="https://…" />
              </Field>
              <Field label="Allergens (comma separated)">
                <input value={form.allergens} onChange={set("allergens")} placeholder="gluten, milk" />
              </Field>
              <Field label="NOVA group">
                <select value={form.novaGroup} onChange={set("novaGroup")}>
                  <option value="">Unknown</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </Field>
              <Field label="Nutri-Score grade">
                <select value={form.nutriscoreGrade} onChange={set("nutriscoreGrade")}>
                  <option value="">Unknown</option>
                  {["a", "b", "c", "d", "e"].map((g) => (
                    <option key={g} value={g}>{g.toUpperCase()}</option>
                  ))}
                </select>
              </Field>
            </div>

            {/* Ingredients */}
            <div>
              <span className="mb-2 block font-medium">Ingredients *</span>
              <textarea
                value={form.ingredientsText}
                onChange={set("ingredientsText")}
                rows={4}
                placeholder="Type ingredients separated by commas, OR upload a photo below."
                className="w-full"
              />

              {/* Photo upload */}
              <div className="mt-3">
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="preview"
                      className="h-40 rounded-2xl object-contain ring-1 ring-vanilla-cream"
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white shadow"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <label className="flex w-fit cursor-pointer items-center gap-2 rounded-full bg-olive-leaf/10 px-4 py-2 text-sm font-semibold text-olive-leaf transition hover:bg-olive-leaf/20">
                    <ImagePlus size={16} /> Upload ingredient photo (OCR)
                    <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
                  </label>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  We'll extract the text from the photo and analyze it.
                </p>
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{error}</p>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Analyzing & saving…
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
    <span className="mb-2 block">{label}</span>
    {children}
  </label>
);

export default AddProductPage;
