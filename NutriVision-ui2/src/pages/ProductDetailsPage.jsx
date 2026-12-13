import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Loader2, ArrowLeft, Leaf, Flame, Beef, Droplet, Wheat,
  Pencil, PlusCircle, PackageSearch, ListTree, FileText, Info, Sparkles,
  Trash2, Flag,
} from "lucide-react";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import ScoreBadge, { ScoreBar } from "../components/product/ScoreBadge";
import IngredientList from "../components/product/IngredientList";
import { ComplaintModal } from "../components/complaints/ComplaintModal";
import useAuthStore from "../store/authStore";
import { getProduct, teachIngredient, classifyIngredients, reanalyzeProduct, getRecommendations, deleteProduct } from "../services/api";

const NUTRI_LABELS = {
  energy_kcal: { label: "Energy", unit: "kcal", icon: Flame },
  proteins: { label: "Proteins", unit: "g", icon: Beef },
  carbohydrates: { label: "Carbs", unit: "g", icon: Wheat },
  fat: { label: "Fat", unit: "g", icon: Droplet },
  saturated_fat: { label: "Saturated Fat", unit: "g", icon: Droplet },
  sugars: { label: "Sugars", unit: "g", icon: Droplet },
  sodium: { label: "Sodium", unit: "mg", icon: Droplet },
  fiber: { label: "Fiber", unit: "g", icon: Leaf },
};

const inputClass = "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const ProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [teachOpen, setTeachOpen] = useState(false);
  const [teach, setTeach] = useState({ name: "", category: "good", reason: "" });
  const [teachMsg, setTeachMsg] = useState("");
  const [recommendations, setRecommendations] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [complaintOpen, setComplaintOpen] = useState(false);
  const [complaintInitialData, setComplaintInitialData] = useState(null);

  const ownerId = product?.createdBy?._id || product?.createdBy || null;
  const isOwner = !!user && !!ownerId && String(ownerId) === String(user._id || user.id);
  const isStaff = !!user && (user.role === "supervisor" || user.role === "administrator");
  const canDirectEdit = isOwner || isStaff;
  const canDelete = isOwner || isStaff;

  useEffect(() => {
    getProduct(id)
      .then((r) => setProduct(r.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!product) return;
    getRecommendations(id)
      .then((r) => setRecommendations(r.data))
      .catch(() => setRecommendations(null));
  }, [id, product]);

  const handleAddAll = async (names) => {
    if (!user) {
      const err = new Error(
        "You need to login — AI classification requires an account."
      );
      err.code = "AUTH_REQUIRED";
      throw err;
    }
    try {
      const res = await classifyIngredients(names);
      if (res.status !== "success") {
        throw new Error(res.message || "AI could not classify");
      }
      const r = await reanalyzeProduct(id);
      setProduct(r.data);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401) {
        const e = new Error("You need to login — AI classification requires an account.");
        e.code = "AUTH_REQUIRED";
        throw e;
      }
      if (status === 403) {
        const e = new Error(
          "Your account doesn't have permission to add ingredients. Ask an administrator to grant supervisor access."
        );
        e.code = "PERMISSION_DENIED";
        throw e;
      }
      throw err;
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this product permanently?")) return;
    setDeleting(true);
    try {
      await deleteProduct(id);
      navigate("/products");
    } catch (err) {
      alert(err.response?.data?.error || "Delete failed.");
      setDeleting(false);
    }
  };

  const handleRaiseIngredientComplaint = (ingredient) => {
    setComplaintInitialData({
      category: "ingredient_issue",
      title: `${ingredient} complaint`,
      description: `Issue with ingredient "${ingredient}" in product "${product?.name}". `,
      relatedProduct: id,
      relatedIngredient: ingredient,
    });
    setComplaintOpen(true);
  };

  const handleReportProduct = () => {
    setComplaintInitialData({
      category: "wrong_data",
      title: `Issue with ${product?.name}`,
      description: "",
      relatedProduct: id,
    });
    setComplaintOpen(true);
  };

  if (loading) {
    return (
      <>
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-porcelain text-olive-leaf">
          <Loader2 size={36} className="animate-spin" />
        </div>
      </>
    );
  }

  if (notFound || !product) {
    return (
      <>
        <main className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center gap-4 bg-porcelain">
          <p className="text-lg font-medium text-copperwood">Product not found.</p>
          <Link to="/scan">
            <Button className="bg-olive-leaf text-white hover:bg-black-forest">Scan a product</Button>
          </Link>
        </main>
      </>
    );
  }

  const n = product.nutriments || {};
  const alt = product.alternatives || [];

  return (
    <>
      <main className="min-h-[calc(100vh-4rem)] bg-porcelain pb-20">
        <Container className="max-w-5xl">
          <Link
            to="/products"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-olive-leaf transition hover:text-copperwood"
          >
            <ArrowLeft size={16} /> All products
          </Link>

          {/* Header Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream sm:p-8"
          >
            <div className="grid items-center gap-8 sm:grid-cols-[160px_1fr]">
              <div className="mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl bg-cornsilk ring-1 ring-vanilla-cream">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-2" />
                ) : (
                  <span className="text-5xl">🥦</span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {product.category && (
                    <span className="rounded-full bg-pearl-beige px-3 py-1 text-xs font-semibold text-olive-leaf">
                      {product.category}
                    </span>
                  )}
                  {product.source && (
                    <span className="rounded-full bg-vanilla-cream px-3 py-1 text-xs capitalize text-olive-leaf/80">
                      {product.source.replace("_", " ")}
                    </span>
                  )}
                </div>
                
                <h2 className="mt-3 text-3xl font-bold text-black-forest">{product.name}</h2>
                {product.brand && <p className="text-lg text-olive-leaf/80">{product.brand}</p>}
                {product.barcode && (
                  <p className="mt-1 text-sm text-olive-leaf/50">Barcode: {product.barcode}</p>
                )}
                {product.createdBy?.name && (
                  <p className="mt-1 text-sm text-olive-leaf/50">
                    Added by {product.createdBy.name}
                    {isOwner && <span className="ml-1 font-bold text-olive-leaf">(you)</span>}
                  </p>
                )}

                <div className="mt-5">
                  <ScoreBadge score={product.scores?.overall ?? product.analysis?.score ?? 0} verdict={product.verdict} />
                </div>
                <div className="mt-5 max-w-md">
                  <ScoreBar score={product.scores?.overall ?? product.analysis?.score ?? 0} verdict={product.verdict} />
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    className="flex items-center gap-2 bg-olive-leaf text-white hover:bg-black-forest"
                    onClick={() => navigate(user ? `/products/${id}/edit` : "/login")}
                  >
                    <Pencil size={16} /> {canDirectEdit || !user ? "Edit Product" : "Propose Update"}
                  </Button>
                  {user && !canDirectEdit && (
                    <Button
                      className="flex items-center gap-2 bg-cornsilk text-copperwood ring-1 ring-sunlit-clay/40 hover:bg-vanilla-cream"
                      onClick={handleReportProduct}
                    >
                      <Flag size={16} /> Report issue
                    </Button>
                  )}
                  {user && canDelete && (
                    <Button
                      className="flex items-center gap-2 bg-bad text-white hover:opacity-90 disabled:opacity-50"
                      onClick={handleDelete}
                      disabled={deleting}
                    >
                      <Trash2 size={16} /> {deleting ? "Deleting…" : "Delete"}
                    </Button>
                  )}
                  {isStaff && (
                    <Button
                      className="flex items-center gap-2 bg-sunlit-clay text-white hover:bg-copperwood"
                      onClick={() => setTeachOpen((v) => !v)}
                    >
                      <PlusCircle size={16} /> Teach AI an ingredient
                    </Button>
                  )}
                </div>
                {!user && (
                  <p className="mt-3 text-xs text-olive-leaf/60">
                    <Link to="/login" className="font-bold text-copperwood hover:underline">Login</Link> to edit, report or add products — your name is recorded on every change.
                  </p>
                )}
                {user && !canDirectEdit && (
                  <p className="mt-3 text-xs text-olive-leaf/60">
                    This product was added by someone else — your edits go to a supervisor for review first.
                  </p>
                )}
              </div>
            </div>
          </motion.div>

          {teachOpen && (
            <TeachPanel
              value={teach}
              onChange={setTeach}
              message={teachMsg}
              onSubmit={async (e) => {
                e.preventDefault();
                setTeachMsg("");
                try {
                  const r = await teachIngredient({
                    name: teach.name,
                    category: teach.category,
                    reason: teach.reason || undefined,
                  });
                  setTeachMsg(
                    r.status === "success"
                      ? `${r.message} (active on next scan)`
                      : r.message || "Failed"
                  );
                  if (r.status === "success") {
                    setTeach({ name: "", category: "good", reason: "" });
                  }
                } catch {
                  setTeachMsg("Could not reach the ML service.");
                }
              }}
            />
          )}

          {/* Body Grid */}
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Left: Ingredient Analysis */}
            <Panel title="Ingredient Analysis" icon={<ListTree size={20} />}>
              <IngredientList
                analysis={product.analysis}
                onAddAll={handleAddAll}
                productId={id}
                onRaiseComplaint={handleRaiseIngredientComplaint}
              />
            </Panel>

            {/* Right: Nutrition & Info */}
            <div className="space-y-6">
              <Panel title="Nutrition (per 100g)" icon={<Flame size={20} />}>
                {Object.keys(n).length === 0 ? (
                  <p className="text-sm text-olive-leaf/60">No nutrition data available.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(n).map(([k, v]) => {
                      const meta = NUTRI_LABELS[k];
                      if (!meta) return null;
                      const Icon = meta.icon;
                      return (
                        <div key={k} className="flex items-center gap-3 rounded-xl bg-cornsilk p-3 ring-1 ring-vanilla-cream transition hover:ring-sunlit-clay">
                          <div className="rounded-lg bg-olive-leaf/10 p-2">
                            <Icon size={16} className="text-olive-leaf" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-olive-leaf/70">{meta.label}</p>
                            <p className="text-base font-bold text-black-forest">
                              {v} <span className="text-xs font-normal">{meta.unit}</span>
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>

              <Panel title="Product Info" icon={<Info size={20} />}>
                <InfoRow label="Serving size" value={product.servingSize} />
                <InfoRow
                  label="Nutri-Score"
                  value={
                    product.nutriscoreGrade ? (
                      <span className="rounded-md bg-black-forest px-2 py-0.5 text-sm font-bold uppercase text-white">
                        {product.nutriscoreGrade}
                      </span>
                    ) : null
                  }
                />
                <InfoRow label="NOVA group" value={product.novaGroup} />
                <InfoRow
                  label="Allergens"
                  value={
                    product.allergens?.length ? (
                      <span className="flex flex-wrap gap-1.5">
                        {product.allergens.map((a, i) => (
                          <span key={i} className="rounded-full bg-bad/10 px-2.5 py-0.5 text-xs font-medium text-bad ring-1 ring-bad/25">
                            {a}
                          </span>
                        ))}
                      </span>
                    ) : null
                  }
                />
                <InfoRow label="Times scanned" value={product.timesScanned} />
              </Panel>

              {/* Structured ingredients */}
              {product.structuredIngredients?.length > 0 && (
                <Panel title="Parsed Ingredients" icon={<ListTree size={20} />}>
                  <ul className="divide-y divide-vanilla-cream">
                    {product.structuredIngredients.map((ing, i) => (
                      <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                        <span className="flex items-center gap-2 capitalize text-black-forest">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pearl-beige text-xs font-bold text-olive-leaf">{i + 1}</span>
                          {ing.name}
                        </span>
                        <span className="rounded-md bg-cornsilk px-2 py-0.5 text-xs font-semibold text-olive-leaf">
                          {ing.value != null ? `${ing.value}${ing.unit || ""}` : "—"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </div>
          </div>

          {/* Alternatives */}
          <Panel title="Healthier Alternatives" icon={<PackageSearch size={20} />} className="mt-6">
            {alt.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {alt.map((a, i) => (
                  <Link
                    key={i}
                    to={`/products/${a._id}`}
                    className="group rounded-2xl border border-vanilla-cream bg-cornsilk p-4 transition hover:shadow-md hover:border-sunlit-clay hover:-translate-y-1"
                  >
                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-porcelain ring-1 ring-vanilla-cream">
                      {a.imageUrl ? (
                        <img src={a.imageUrl} alt={a.name} className="h-full w-full object-contain p-1" />
                      ) : (
                        <span className="text-2xl">🥦</span>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block truncate font-bold text-black-forest group-hover:text-olive-leaf">
                          {a.name}
                        </span>
                        {a.brand && (
                          <span className="text-xs text-olive-leaf/60">{a.brand}</span>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-olive-leaf px-2 py-0.5 text-xs font-bold text-white">
                        {a.score}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-porcelain p-6 text-center">
                <p className="text-sm text-olive-leaf/60">
                  No better alternatives found in the database yet.
                </p>
              </div>
            )}
          </Panel>

          {/* ML Recommendations */}
          {recommendations && recommendations.alternatives?.length > 0 && (
            <Panel title="AI Food Suggestions" icon={<Sparkles size={20} />} className="mt-6">
              {recommendations.recommendation_reason?.length > 0 && (
                <div className="mb-4 rounded-xl bg-pearl-beige/40 p-3">
                  <p className="text-xs font-medium text-olive-leaf/70">Why these?</p>
                  <ul className="mt-1 space-y-0.5">
                    {recommendations.recommendation_reason.map((r, i) => (
                      <li key={i} className="text-sm text-black-forest">• {r}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recommendations.alternatives.map((a, i) => (
                  <div key={i} className="rounded-2xl border border-vanilla-cream bg-cornsilk p-4 transition hover:shadow-md">
                    <p className="font-bold text-black-forest">{a.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-olive-leaf/70">{a.reason}</p>
                    {a.tags?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {a.tags.map((t, j) => (
                          <span key={j} className="rounded-full bg-vanilla-cream px-2 py-0.5 text-[10px] font-medium text-olive-leaf">
                            {t.replace("_", " ")}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* Extracted text */}
          {product.extractedText && (
            <Panel title="Extracted Text (OCR)" icon={<FileText size={20} />} className="mt-6">
              <p className="whitespace-pre-wrap rounded-xl bg-cornsilk p-4 text-sm text-olive-leaf/80 ring-1 ring-vanilla-cream">{product.extractedText}</p>
            </Panel>
          )}

          {/* Complaint Modal */}
          <ComplaintModal
            isOpen={complaintOpen}
            onClose={() => setComplaintOpen(false)}
            initialData={complaintInitialData || undefined}
            onSuccess={() => {
              // Optionally show toast
            }}
          />
        </Container>
      </main>
    </>
  );
};

// Reusable Panel Component
const Panel = ({ title, icon, children, className = "" }) => (
  <div className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream ${className}`}>
    <h3 className="mb-5 flex items-center gap-2 text-lg font-bold text-black-forest">
      <span className="text-olive-leaf">{icon}</span>
      {title}
    </h3>
    {children}
  </div>
);

// Reusable Info Row
const InfoRow = ({ label, value }) => (
  <div className="flex items-center justify-between border-b border-vanilla-cream py-2.5 last:border-0">
    <span className="text-sm text-olive-leaf/70">{label}</span>
    <span className="text-sm font-semibold text-black-forest">{value ?? "—"}</span>
  </div>
);

// Mini form to teach the ML
const TeachPanel = ({ value, onChange, message, onSubmit }) => (
  <motion.div 
    initial={{ opacity: 0, height: 0 }}
    animate={{ opacity: 1, height: "auto" }}
    className="mt-6 rounded-3xl border border-sunlit-clay/30 bg-cornsilk/50 p-6"
  >
    <h4 className="mb-1 flex items-center gap-2 text-lg font-bold text-black-forest">
      <PlusCircle size={18} className="text-copperwood" /> Teach the AI a new ingredient
    </h4>
    <p className="mb-4 text-sm text-olive-leaf/70">
      Found an "unrecognized" ingredient? Add it to the database so future scans classify it correctly.
    </p>
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_140px_1fr_auto]">
      <input
        placeholder="Ingredient name"
        value={value.name}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
        className={inputClass}
        required
      />
      <select
        value={value.category}
        onChange={(e) => onChange({ ...value, category: e.target.value })}
        className={inputClass}
      >
        <option value="good">good</option>
        <option value="neutral">neutral</option>
        <option value="warning">warning</option>
        <option value="harmful">harmful</option>
      </select>
      <input
        placeholder="Reason (optional)"
        value={value.reason}
        onChange={(e) => onChange({ ...value, reason: e.target.value })}
        className={inputClass}
      />
      <Button type="submit" className="whitespace-nowrap bg-olive-leaf text-white hover:bg-black-forest">
        Add to DB
      </Button>
    </form>
    {message && <p className="mt-3 text-sm font-medium text-olive-leaf">{message}</p>}
  </motion.div>
);

export default ProductDetailsPage;