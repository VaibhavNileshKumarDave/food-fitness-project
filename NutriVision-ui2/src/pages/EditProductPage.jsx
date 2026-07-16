import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Loader2, ArrowLeft, Save } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { getProduct, updateProduct } from "../services/api";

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

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-screen items-center justify-center bg-cornsilk text-olive-leaf">
          <Loader2 size={32} className="animate-spin" />
        </div>
      </>
    );
  }

  if (!form) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cornsilk">
          <p className="text-gray-600">{error || "Product not found."}</p>
          <Link to="/products">
            <Button>Back to products</Button>
          </Link>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-cornsilk pt-28 pb-20">
        <Container className="max-w-3xl">
          <Link
            to={`/products/${id}`}
            className="mb-4 inline-flex items-center gap-1.5 text-sm text-olive-leaf hover:underline"
          >
            <ArrowLeft size={16} /> Back to product
          </Link>
          <h2>Edit Product</h2>

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6 rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-vanilla-cream backdrop-blur-sm sm:p-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Product name">
                <input value={form.name} onChange={set("name")} />
              </Field>
              <Field label="Barcode">
                <input value={form.barcode || ""} disabled className="opacity-60" />
              </Field>
              <Field label="Brand">
                <input value={form.brand || ""} onChange={set("brand")} />
              </Field>
              <Field label="Category">
                <input value={form.category || ""} onChange={set("category")} />
              </Field>
              <Field label="Image URL">
                <input
                  value={form.imageUrl || ""}
                  onChange={set("imageUrl")}
                  placeholder="https://…"
                />
              </Field>
              <Field label="Serving size">
                <input
                  value={form.servingSize || ""}
                  onChange={set("servingSize")}
                />
              </Field>
              <Field label="Allergens (comma separated)">
                <input value={form.allergens || ""} onChange={set("allergens")} />
              </Field>
              <Field label="NOVA group">
                <select value={form.novaGroup || ""} onChange={set("novaGroup")}>
                  <option value="">Unknown</option>
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nutri-Score grade">
                <select
                  value={form.nutriscoreGrade || ""}
                  onChange={set("nutriscoreGrade")}
                >
                  <option value="">Unknown</option>
                  {["a", "b", "c", "d", "e"].map((g) => (
                    <option key={g} value={g}>
                      {g.toUpperCase()}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Nutri-Score score">
                <input
                  value={form.nutriscoreScore || ""}
                  onChange={set("nutriscoreScore")}
                  placeholder="0-100"
                />
              </Field>
            </div>

            <label className="block">
              <span className="mb-2 block">Extracted / Ingredient Text</span>
              <textarea
                value={form.extractedText || ""}
                onChange={set("extractedText")}
                rows={4}
                className="w-full"
              />
            </label>

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Save size={16} /> Save Changes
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
    <span className="mb-2 block">{label}</span>
    {children}
  </label>
);

export default EditProductPage;
