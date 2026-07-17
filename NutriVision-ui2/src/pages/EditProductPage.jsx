import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Loader2, ArrowLeft, Save, Pencil } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { getProduct, updateProduct } from "../services/api";

// Consistent Input Styles
const inputClass = "w-full rounded-xl border border-[#e4e2c7] bg-[#fefae0]/30 px-4 py-2.5 text-[#283618] placeholder:text-[#606c38]/40 outline-none transition focus:border-[#dda15e] focus:ring-2 focus:ring-[#dda15e]/30";
const disabledClass = "w-full cursor-not-allowed rounded-xl border border-[#e4e2c7] bg-[#f6e4c0]/30 px-4 py-2.5 text-[#606c38]/50 outline-none";

const EditProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getProduct(id)
      .then((r) => setForm(toForm(r.data)))
      .catch(() => setError("Could not load product."))
      .finally(() => setLoading(false));
  }, [id]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const payload = {
      name: form.name,
      brand: form.brand || undefined,
      category: form.category || undefined,
      imageUrl: form.imageUrl || undefined,
      servingSize: form.servingSize || undefined,
      allergens: form.allergens
        ? form.allergens.split(",").map((a) => a.trim()).filter(Boolean)
        : undefined,
      novaGroup: form.novaGroup ? Number(form.novaGroup) : undefined,
      nutriscoreGrade: form.nutriscoreGrade || undefined,
      nutriscoreScore: form.nutriscoreScore
        ? Number(form.nutriscoreScore)
        : undefined,
      extractedText: form.extractedText || undefined,
    };
    try {
      await updateProduct(id, payload);
      navigate(`/products/${id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save.");
      setSaving(false);
    }
  };

  // 1. Loading State
  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-screen items-center justify-center bg-[#f4f4f0] text-[#606c38]">
          <Loader2 size={32} className="animate-spin" />
        </div>
      </>
    );
  }

  // 2. Error State
  if (!form) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f4f4f0]">
          <p className="text-lg font-medium text-[#bc6c25]">{error || "Product not found."}</p>
          <Link to="/products">
            <Button className="bg-[#606c38] text-white hover:bg-[#283618]">Back to products</Button>
          </Link>
        </main>
      </>
    );
  }

  // 3. Main Render
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f4f4f0] pt-28 pb-20">
        <Container className="max-w-3xl">
          <Link
            to={`/products/${id}`}
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#606c38] transition hover:text-[#bc6c25]"
          >
            <ArrowLeft size={16} /> Back to product
          </Link>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#dda15e] p-2 text-white">
              <Pencil size={24} />
            </div>
            <h2 className="text-3xl font-bold text-[#283618]">Edit Product</h2>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e4e2c7] sm:p-8"
          >
            {/* Basic Info Grid */}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Product name">
                <input className={inputClass} value={form.name} onChange={set("name")} />
              </Field>
              <Field label="Barcode (Locked)">
                <input className={disabledClass} value={form.barcode || ""} disabled />
              </Field>
              <Field label="Brand">
                <input className={inputClass} value={form.brand || ""} onChange={set("brand")} />
              </Field>
              <Field label="Category">
                <input className={inputClass} value={form.category || ""} onChange={set("category")} />
              </Field>
              <Field label="Image URL">
                <input className={inputClass} value={form.imageUrl || ""} onChange={set("imageUrl")} placeholder="https://…" />
              </Field>
              <Field label="Serving size">
                <input className={inputClass} value={form.servingSize || ""} onChange={set("servingSize")} />
              </Field>
              <Field label="Allergens (comma separated)">
                <input className={inputClass} value={form.allergens || ""} onChange={set("allergens")} />
              </Field>
              <Field label="NOVA group">
                <select className={inputClass} value={form.novaGroup || ""} onChange={set("novaGroup")}>
                  <option value="">Unknown</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>Group {n}</option>
                  ))}
                </select>
              </Field>
              <Field label="Nutri-Score grade">
                <select className={inputClass} value={form.nutriscoreGrade || ""} onChange={set("nutriscoreGrade")}>
                  <option value="">Unknown</option>
                  {["a", "b", "c", "d", "e"].map((g) => (
                    <option key={g} value={g}>{g.toUpperCase()}</option>
                  ))}
                </select>
              </Field>
              <Field label="Nutri-Score score">
                <input className={inputClass} type="number" value={form.nutriscoreScore || ""} onChange={set("nutriscoreScore")} placeholder="0-100" />
              </Field>
            </div>

            {/* Extracted Text Area */}
            <div className="border-t border-[#e4e2c7] pt-6">
              <span className="mb-2 block text-sm font-semibold text-[#283618]">
                Extracted / Ingredient Text
              </span>
              <textarea
                value={form.extractedText || ""}
                onChange={set("extractedText")}
                rows={5}
                className={`${inputClass} resize-none`}
              />
              <p className="mt-2 text-xs text-[#606c38]/60">
                Editing this text will update the raw ingredients list for future analysis.
              </p>
            </div>

            {/* Error & Submit */}
            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-600 ring-1 ring-red-200">
                {error}
              </p>
            )}

            <Button 
              type="submit" 
              className="w-full bg-[#606c38] py-3 text-base font-bold text-white hover:bg-[#283618] disabled:opacity-50" 
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Save size={18} /> Save Changes
                </>
              )}
            </Button>
          </form>
        </Container>
      </main>
      <Footer />
    </>
  );
};

// Helper: Convert DB product to form state
function toForm(p) {
  return {
    name: p.name || "",
    barcode: p.barcode || "",
    brand: p.brand || "",
    category: p.category || "",
    imageUrl: p.imageUrl || "",
    servingSize: p.servingSize || "",
    allergens: (p.allergens || []).join(", "),
    novaGroup: p.novaGroup ?? "",
    nutriscoreGrade: p.nutriscoreGrade || "",
    nutriscoreScore: p.nutriscoreScore ?? "",
    extractedText: p.extractedText || "",
  };
}

const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-medium text-[#283618]">{label}</span>
    {children}
  </label>
);

export default EditProductPage;
