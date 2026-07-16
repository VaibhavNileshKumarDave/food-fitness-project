import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Loader2,
  ArrowLeft,
  Leaf,
  Flame,
  Beef,
  Droplet,
  Wheat,
  Star,
  Pencil,
  PlusCircle,
} from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import ScoreBadge, { ScoreBar } from "../components/product/ScoreBadge";
import IngredientList from "../components/product/IngredientList";
import { getProduct, teachIngredient, classifyIngredients, reanalyzeProduct } from "../services/api";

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

const ProductDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [teachOpen, setTeachOpen] = useState(false);
  const [teach, setTeach] = useState({ name: "", category: "good", reason: "" });
  const [teachMsg, setTeachMsg] = useState("");

  useEffect(() => {
    getProduct(id)
      .then((r) => setProduct(r.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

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
        <div className="flex min-h-screen items-center justify-center bg-cornsilk text-olive-leaf">
          <Loader2 size={36} className="animate-spin" />
        </div>
      </>
    );
  }

  if (notFound || !product) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cornsilk">
          <p className="text-lg text-gray-600">Product not found.</p>
          <Link to="/scan">
            <Button>Scan a product</Button>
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
      <main className="min-h-screen bg-cornsilk pb-20 pt-28">
        <Container className="max-w-5xl">
          <Link
            to="/products"
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-olive-leaf hover:underline"
          >
            <ArrowLeft size={16} /> All products
          </Link>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-vanilla-cream backdrop-blur-sm sm:p-8"
          >
            <div className="grid items-center gap-6 sm:grid-cols-[160px_1fr]">
              <div className="mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-olive-leaf/5 to-copperwood/5">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-2" />
                ) : (
                  <span className="text-5xl">🍎</span>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {product.category && (
                    <span className="rounded-full bg-cornsilk px-3 py-1 text-xs font-medium text-olive-leaf">
                      {product.category}
                    </span>
                  )}
                  {product.source && (
                    <span className="rounded-full bg-vanilla-cream px-3 py-1 text-xs capitalize text-gray-500">
                      {product.source.replace("_", " ")}
                    </span>
                  )}
                </div>
                <h2 className="mt-2">{product.name}</h2>
                {product.brand && <p className="text-gray-500">{product.brand}</p>}
                {product.barcode && (
                  <p className="mt-1 text-sm text-gray-400">Barcode: {product.barcode}</p>
                )}

                <div className="mt-4">
                  <ScoreBadge score={product.scores?.overall ?? product.analysis?.score ?? 0} verdict={product.verdict} />
                </div>
                <div className="mt-4 max-w-md">
                  <ScoreBar score={product.scores?.overall ?? product.analysis?.score ?? 0} verdict={product.verdict} />
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <Button
                    className="flex items-center gap-2"
                    onClick={() => navigate(`/products/${id}/edit`)}
                  >
                    <Pencil size={16} /> Edit Product
                  </Button>
                  <Button
                    variant="secondary"
                    className="flex items-center gap-2"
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

          {/* Body */}
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Analysis */}
            <Panel title="Ingredient Analysis">
              <IngredientList
                analysis={product.analysis}
                onAddAll={handleAddAll}
              />
            </Panel>

            {/* Nutrition + OFC */}
            <div className="space-y-6">
              <Panel title="Nutrition (per 100g)">
                {Object.keys(n).length === 0 ? (
                  <p className="text-sm text-gray-500">No nutrition data available.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {Object.entries(n).map(([k, v]) => {
                      const meta = NUTRI_LABELS[k];
                      if (!meta) return null;
                      const Icon = meta.icon;
                      return (
                        <div key={k} className="flex items-center gap-3 rounded-2xl bg-cornsilk p-3">
                          <Icon size={18} className="text-olive-leaf" />
                          <div>
                            <p className="text-xs text-gray-500">{meta.label}</p>
                            <p className="font-semibold text-black-forest">
                              {v} {meta.unit}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Panel>

              <Panel title="Product Info">
                <InfoRow label="Serving size" value={product.servingSize} />
                <InfoRow
                  label="Nutri-Score"
                  value={
                    product.nutriscoreGrade ? (
                      <span className="rounded-md bg-black-forest px-2 py-0.5 text-sm font-bold uppercase text-cornsilk">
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
                          <span key={i} className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs text-amber-700 ring-1 ring-amber-200">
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
                <Panel title="Parsed Ingredients">
                  <ul className="divide-y divide-vanilla-cream">
                    {product.structuredIngredients.map((ing, i) => (
                      <li key={i} className="flex items-center justify-between py-2 text-sm">
                        <span className="capitalize text-black-forest">
                          {i + 1}. {ing.name}
                        </span>
                        <span className="text-gray-500">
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
          {alt.length > 0 && (
            <Panel title="Healthier Alternatives" className="mt-6">
              <div className="grid gap-4 sm:grid-cols-3">
                {alt.map((a, i) => (
                  <div key={i} className="rounded-2xl bg-cornsilk p-4">
                    <div className="flex items-center gap-2">
                      <Star size={16} className="text-copperwood" />
                      <span className="font-semibold text-black-forest">{a.name}</span>
                    </div>
                    {a.brand && <p className="text-sm text-gray-500">{a.brand}</p>}
                    <p className="mt-1 text-sm font-bold text-olive-leaf">Score: {a.score}</p>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {/* Extracted text */}
          {product.extractedText && (
            <Panel title="Extracted Text" className="mt-6">
              <p className="whitespace-pre-wrap text-sm text-gray-600">{product.extractedText}</p>
            </Panel>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
};

const Panel = ({ title, children, className = "" }) => (
  <div className={`rounded-3xl bg-white/80 p-6 shadow-sm ring-1 ring-vanilla-cream backdrop-blur-sm ${className}`}>
    <h3 className="mb-4 flex items-center gap-2 text-black-forest">{title}</h3>
    {children}
  </div>
);

const InfoRow = ({ label, value }) => (
  <div className="flex items-center justify-between border-b border-vanilla-cream py-2 last:border-0">
    <span className="text-sm text-gray-500">{label}</span>
    <span className="text-sm font-medium text-black-forest">{value ?? "—"}</span>
  </div>
);

/** Mini form to teach the ML a new ingredient from the "unrecognized" list. */
const TeachPanel = ({ value, onChange, message, onSubmit }) => (
  <div className="mt-6 rounded-3xl bg-olive-leaf/5 p-6 ring-1 ring-olive-leaf/20">
    <h4 className="mb-1 text-black-forest">Teach the AI a new ingredient</h4>
    <p className="mb-4 text-sm text-gray-500">
      Found an "unrecognized" ingredient? Add it to the database so future scans
      classify it correctly (takes effect on the next analysis — no restart).
    </p>
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_140px_1fr_auto]">
      <input
        placeholder="ingredient name"
        value={value.name}
        onChange={(e) => onChange({ ...value, name: e.target.value })}
        className="w-full"
      />
      <select
        value={value.category}
        onChange={(e) => onChange({ ...value, category: e.target.value })}
      >
        <option value="good">good</option>
        <option value="neutral">neutral</option>
        <option value="warning">warning</option>
        <option value="harmful">harmful</option>
      </select>
      <input
        placeholder="reason (optional)"
        value={value.reason}
        onChange={(e) => onChange({ ...value, reason: e.target.value })}
        className="w-full"
      />
      <Button type="submit" className="whitespace-nowrap">
        Add to DB
      </Button>
    </form>
    {message && <p className="mt-3 text-sm text-olive-leaf">{message}</p>}
  </div>
);

export default ProductDetailsPage;
