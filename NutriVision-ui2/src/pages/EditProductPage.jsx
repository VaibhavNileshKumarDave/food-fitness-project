import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Loader2, ArrowLeft, Save, Pencil } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import useAuthStore from "../store/authStore";
import { getProduct, updateProduct } from "../services/api";

// Consistent Input Styles
const inputClass = "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";
const disabledClass = "w-full cursor-not-allowed rounded-xl border border-vanilla-cream bg-pearl-beige/30 px-4 py-2.5 text-olive-leaf/50 outline-none";

const EditProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [form, setForm] = useState(null);
  const [raw, setRaw] = useState(null);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getProduct(id)
      .then((r) => {
        setRaw(r.data);
        setForm(toForm(r.data));
      })
      .catch(() => setError("Could not load product."))
      .finally(() => setLoading(false));
  }, [id]);

  // Owners + supervisors/admins edit directly; everyone else proposes
  // an update that lands in the supervisor review queue.
  const ownerId = raw?.createdBy?._id || raw?.createdBy || null;
  const isOwner = !!user && !!ownerId && String(ownerId) === String(user._id || user.id);
  const isStaff = !!user && (user.role === "supervisor" || user.role === "administrator");
  const canDirectEdit = isOwner || isStaff;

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
      // Only used when the edit goes to review (non-owners):
      reason: !canDirectEdit && reason.trim() ? reason.trim() : undefined,
    };
    try {
      const res = await updateProduct(id, payload);
      if (res.submittedForReview) {
        // Backend queued it as an update request (HTTP 202)
        navigate("/profile");
      } else {
        navigate(`/products/${id}`);
      }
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
        <div className="flex min-h-screen items-center justify-center bg-porcelain text-olive-leaf">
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
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-porcelain">
          <p className="text-lg font-medium text-copperwood">{error || "Product not found."}</p>
          <Link to="/products">
            <Button className="bg-olive-leaf text-white hover:bg-black-forest">Back to products</Button>
          </Link>
        </main>
      </>
    );
  }

  // 3. Main Render
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-porcelain pt-28 pb-20">
        <Container className="max-w-3xl">
          <Link
            to={`/products/${id}`}
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-olive-leaf transition hover:text-copperwood"
          >
            <ArrowLeft size={16} /> Back to product
          </Link>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sunlit-clay p-2 text-white">
              <Pencil size={24} />
            </div>
            <h2 className="text-3xl font-bold text-black-forest">
              {raw && !canDirectEdit ? "Propose Update" : "Edit Product"}
            </h2>
          </div>

          {raw && !canDirectEdit && (
            <div className="mt-4 rounded-2xl bg-pearl-beige/50 p-4 text-sm text-olive-leaf ring-1 ring-vanilla-cream">
              <span className="font-bold text-black-forest">Heads up:</span> this product was
              added by {raw.createdBy?.name || "someone else"}, so your changes will be sent
              to a supervisor for review instead of going live immediately.
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-8 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream sm:p-8"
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
            <div className="border-t border-vanilla-cream pt-6">
              <span className="mb-2 block text-sm font-semibold text-black-forest">
                Extracted / Ingredient Text
              </span>
              <textarea
                value={form.extractedText || ""}
                onChange={set("extractedText")}
                rows={5}
                className={`${inputClass} resize-none`}
              />
              <p className="mt-2 text-xs text-olive-leaf/60">
                Editing this text will update the raw ingredients list for future analysis.
              </p>
            </div>

            {/* Reason — only for proposals going to review */}
            {raw && !canDirectEdit && (
              <div className="border-t border-vanilla-cream pt-6">
                <span className="mb-2 block text-sm font-semibold text-black-forest">
                  Why are you proposing this change?
                </span>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  placeholder="e.g. Brand name is misspelled on the label…"
                  className={`${inputClass} resize-none`}
                />
              </div>
            )}

            {/* Error & Submit */}
            {error && (
              <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25">
                {error}
              </p>
            )}

            <Button 
              type="submit" 
              className="w-full bg-olive-leaf py-3 text-base font-bold text-white hover:bg-black-forest disabled:opacity-50" 
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Saving…
                </>
              ) : raw && !canDirectEdit ? (
                <>
                  <Save size={18} /> Submit for Review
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
    <span className="mb-2 block text-sm font-medium text-black-forest">{label}</span>
    {children}
  </label>
);

export default EditProductPage;
