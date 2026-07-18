import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Loader2, ArrowLeft, Leaf, Flame, Beef, Droplet, Wheat,
  Star, Pencil, PlusCircle, PackageSearch, ListTree, FileText, Info, Sparkles,
} from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import ScoreBadge, { ScoreBar } from "../components/product/ScoreBadge";
import IngredientList from "../components/product/IngredientList";
import { getProduct, teachIngredient, classifyIngredients, reanalyzeProduct, getRecommendations } from "../services/api";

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

// Consistent Input Styles for Teach Panel
const inputClass = "w-full rounded-xl border border-[#e4e2c7] bg-[#fefae0]/30 px-4 py-2.5 text-[#283618] placeholder:text-[#606c38]/40 outline-none transition focus:border-[#dda15e] focus:ring-2 focus:ring-[#dda15e]/30";

const ProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [teachOpen, setTeachOpen] = useState(false);
  const [teach, setTeach] = useState({ name: "", category: "good", reason: "" });
  const [teachMsg, setTeachMsg] = useState("");
  const [recommendations, setRecommendations] = useState(null);
  const [recsLoading, setRecsLoading] = useState(false);

  useEffect(() => {
    getProduct(id)
      .then((r) => setProduct(r.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!product) return;
    setRecsLoading(true);
    getRecommendations(id)
      .then((r) => setRecommendations(r.data))
      .catch(() => setRecommendations(null))
      .finally(() => setRecsLoading(false));
  }, [id, product]);

  const handleAddAll = async (names) => {
    const res = await classifyIngredients(names);
    if (res.status !== "success") {
      throw new Error(res.message || "AI could not classify");
    }
    const r = await reanalyzeProduct(id);
    setProduct(r.data);
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="flex min-h-screen items-center justify-center bg-[#f4f4f0] text-[#606c38]">
          <Loader2 size={36} className="animate-spin" />
        </div>
      </>
    );
  }

  if (notFound || !product) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#f4f4f0]">
          <p className="text-lg font-medium text-[#bc6c25]">Product not found.</p>
          <Link to="/scan">
            <Button className="bg-[#606c38] text-white hover:bg-[#283618]">Scan a product</Button>
          </Link>
        </main>
      </>
    );
  }

  const n = product.nutriments || {};
  const alt = product.alternatives || [];

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f4f4f0] pb-20 pt-28">
        <Container className="max-w-5xl">
          <Link
            to="/products"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#606c38] transition hover:text-[#bc6c25]"
          >
            <ArrowLeft size={16} /> All products
          </Link>

          {/* Header Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e4e2c7] sm:p-8"
          >
            <div className="grid items-center gap-8 sm:grid-cols-[160px_1fr]">
              <div className="mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl bg-[#fefae0] ring-1 ring-[#e4e2c7]">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-2" />
                ) : (
                  <span className="text-5xl">🥦</span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {product.category && (
                    <span className="rounded-full bg-[#f6e4c0] px-3 py-1 text-xs font-semibold text-[#606c38]">
                      {product.category}
                    </span>
                  )}
                  {product.source && (
                    <span className="rounded-full bg-[#e4e2c7] px-3 py-1 text-xs capitalize text-[#606c38]/80">
                      {product.source.replace("_", " ")}
                    </span>
                  )}
                </div>
                
                <h2 className="mt-3 text-3xl font-bold text-[#283618]">{product.name}</h2>
                {product.brand && <p className="text-lg text-[#606c38]/80">{product.brand}</p>}
                {product.barcode && (
                  <p className="mt-1 text-sm text-[#606c38]/50">Barcode: {product.barcode}</p>
                )}

                <div className="mt-5">
                  <ScoreBadge score={product.scores?.overall ?? product.analysis?.score ?? 0} verdict={product.verdict} />
                </div>
                <div className="mt-5 max-w-md">
                  <ScoreBar score={product.scores?.overall ?? product.analysis?.score ?? 0} verdict={product.verdict} />
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button
                    className="flex items-center gap-2 bg-[#606c38] text-white hover:bg-[#283618]"
                    onClick={() => navigate(`/products/${id}/edit`)}
                  >
                    <Pencil size={16} /> Edit Product
                  </Button>
                  <Button
                    className="flex items-center gap-2 bg-[#dda15e] text-white hover:bg-[#bc6c25]"
                    onClick={() => setTeachOpen((v) => !v)}
                  >
                    <PlusCircle size={16} /> Teach AI an ingredient
                  </Button>
                </div>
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
              <IngredientList analysis={product.analysis} onAddAll={handleAddAll} />
            </Panel>

            {/* Right: Nutrition & Info */}
            <div className="space-y-6">
              <Panel title="Nutrition (per 100g)" icon={<Flame size={20} />}>
                {Object.keys(n).length === 0 ? (
                  <p className="text-sm text-[#606c38]/60">No nutrition data available.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(n).map(([k, v]) => {
                      const meta = NUTRI_LABELS[k];
                      if (!meta) return null;
                      const Icon = meta.icon;
                      return (
                        <div key={k} className="flex items-center gap-3 rounded-xl bg-[#fefae0] p-3 ring-1 ring-[#e4e2c7] transition hover:ring-[#dda15e]">
                          <div className="rounded-lg bg-[#606c38]/10 p-2">
                            <Icon size={16} className="text-[#606c38]" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-[#606c38]/70">{meta.label}</p>
                            <p className="text-base font-bold text-[#283618]">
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
                      <span className="rounded-md bg-[#283618] px-2 py-0.5 text-sm font-bold uppercase text-white">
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
                          <span key={i} className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700 ring-1 ring-red-200">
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
                  <ul className="divide-y divide-[#e4e2c7]">
                    {product.structuredIngredients.map((ing, i) => (
                      <li key={i} className="flex items-center justify-between py-2.5 text-sm">
                        <span className="flex items-center gap-2 capitalize text-[#283618]">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#f6e4c0] text-xs font-bold text-[#606c38]">{i + 1}</span>
                          {ing.name}
                        </span>
                        <span className="rounded-md bg-[#fefae0] px-2 py-0.5 text-xs font-semibold text-[#606c38]">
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
                    className="group rounded-2xl border border-[#e4e2c7] bg-[#fefae0] p-4 transition hover:shadow-md hover:border-[#dda15e] hover:-translate-y-1"
                  >
                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-[#f4f4f0] ring-1 ring-[#e4e2c7]">
                      {a.imageUrl ? (
                        <img src={a.imageUrl} alt={a.name} className="h-full w-full object-contain p-1" />
                      ) : (
                        <span className="text-2xl">🥦</span>
                      )}
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block truncate font-bold text-[#283618] group-hover:text-[#606c38]">
                          {a.name}
                        </span>
                        {a.brand && (
                          <span className="text-xs text-[#606c38]/60">{a.brand}</span>
                        )}
                      </div>
                      <span className="shrink-0 rounded-full bg-[#606c38] px-2 py-0.5 text-xs font-bold text-white">
                        {a.score}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-[#f4f4f0] p-6 text-center">
                <p className="text-sm text-[#606c38]/60">
                  No better alternatives found in the database yet.
                </p>
              </div>
            )}
          </Panel>

          {/* ML Recommendations */}
          {recommendations && recommendations.alternatives?.length > 0 && (
            <Panel title="AI Food Suggestions" icon={<Sparkles size={20} />} className="mt-6">
              {recommendations.recommendation_reason?.length > 0 && (
                <div className="mb-4 rounded-xl bg-[#f6e4c0]/40 p-3">
                  <p className="text-xs font-medium text-[#606c38]/70">Why these?</p>
                  <ul className="mt-1 space-y-0.5">
                    {recommendations.recommendation_reason.map((r, i) => (
                      <li key={i} className="text-sm text-[#283618]">• {r}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recommendations.alternatives.map((a, i) => (
                  <div key={i} className="rounded-2xl border border-[#e4e2c7] bg-[#fefae0] p-4 transition hover:shadow-md">
                    <p className="font-bold text-[#283618]">{a.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#606c38]/70">{a.reason}</p>
                    {a.tags?.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {a.tags.map((t, j) => (
                          <span key={j} className="rounded-full bg-[#e4e2c7] px-2 py-0.5 text-[10px] font-medium text-[#606c38]">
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
              <p className="whitespace-pre-wrap rounded-xl bg-[#fefae0] p-4 text-sm text-[#606c38]/80 ring-1 ring-[#e4e2c7]">{product.extractedText}</p>
            </Panel>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
};

// Reusable Panel Component
const Panel = ({ title, icon, children, className = "" }) => (
  <div className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e4e2c7] ${className}`}>
    <h3 className="mb-5 flex items-center gap-2 text-lg font-bold text-[#283618]">
      <span className="text-[#606c38]">{icon}</span>
      {title}
    </h3>
    {children}
  </div>
);

// Reusable Info Row
const InfoRow = ({ label, value }) => (
  <div className="flex items-center justify-between border-b border-[#e4e2c7] py-2.5 last:border-0">
    <span className="text-sm text-[#606c38]/70">{label}</span>
    <span className="text-sm font-semibold text-[#283618]">{value ?? "—"}</span>
  </div>
);

// Mini form to teach the ML
const TeachPanel = ({ value, onChange, message, onSubmit }) => (
  <motion.div 
    initial={{ opacity: 0, height: 0 }}
    animate={{ opacity: 1, height: "auto" }}
    className="mt-6 rounded-3xl border border-[#dda15e]/30 bg-[#fefae0]/50 p-6"
  >
    <h4 className="mb-1 flex items-center gap-2 text-lg font-bold text-[#283618]">
      <PlusCircle size={18} className="text-[#bc6c25]" /> Teach the AI a new ingredient
    </h4>
    <p className="mb-4 text-sm text-[#606c38]/70">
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
      <Button type="submit" className="whitespace-nowrap bg-[#606c38] text-white hover:bg-[#283618]">
        Add to DB
      </Button>
    </form>
    {message && <p className="mt-3 text-sm font-medium text-[#606c38]">{message}</p>}
  </motion.div>
);

export default ProductDetailsPage;
