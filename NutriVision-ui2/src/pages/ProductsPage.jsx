import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, ChevronDown, ArrowUpDown, Loader2 } from "lucide-react";
import Container from "../components/ui/Container";
import SectionHeader from "../components/ui/SectionHeader";
import ProductCard from "../components/product/ProductCard";
import Button from "../components/ui/Button";
import { getAllProducts } from "../services/api";

const PAGE_SIZE = 60;

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("normal");

  const SORT_OPTIONS = [
    { value: "normal", label: "Sort: Normal" },
    { value: "score-desc", label: "Score: High → Low" },
    { value: "score-asc", label: "Score: Low → High" },
    { value: "name-asc", label: "Name: A → Z" },
    { value: "name-desc", label: "Name: Z → A" },
  ];

  useEffect(() => {
    getAllProducts({ page: 1, limit: PAGE_SIZE })
      .then((res) => {
        setProducts(res.data || []);
        setTotal(res.total || 0);
        setHasMore(res.hasMore === true);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const next = Math.floor(products.length / PAGE_SIZE) + 1;
      const res = await getAllProducts({ page: next, limit: PAGE_SIZE });
      setProducts((prev) => [...prev, ...(res.data || [])]);
      setTotal(res.total || 0);
      setHasMore(res.hasMore === true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...cats];
  }, [products]);

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      const matchSearch =
        !search ||
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.brand?.toLowerCase().includes(search.toLowerCase());
      const matchCategory =
        category === "All" || p.category === category;
      return matchSearch && matchCategory;
    });

    const scoreOf = (p) => p.scores?.overall ?? p.analysis?.score ?? 0;
    const sorted = [...list];
    switch (sort) {
      case "score-desc":
        sorted.sort((a, b) => scoreOf(b) - scoreOf(a));
        break;
      case "score-asc":
        sorted.sort((a, b) => scoreOf(a) - scoreOf(b));
        break;
      case "name-asc":
        sorted.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        break;
      case "name-desc":
        sorted.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
        break;
      default:
        break;
    }
    return sorted;
  }, [search, category, sort, products]);

  return (
    <>
      <main className="min-h-[calc(100vh-4rem)] bg-porcelain pb-20">
        <Container className="max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <SectionHeader
              title="Explore Products"
              subtitle="Discover healthier food alternatives analyzed by NutriVision AI."
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-10 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-vanilla-cream sm:p-6"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="relative max-w-md flex-1">
                <Search
                  size={20}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-faint"
                />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-full border border-vanilla-cream bg-cornsilk py-3 pl-14 pr-5 outline-none transition-all duration-300 focus:border-olive-leaf"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[170px]">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-vanilla-cream bg-cornsilk px-4 py-3 pr-10 text-sm font-medium text-black-forest outline-none transition-all duration-300 focus:border-olive-leaf focus:ring-2 focus:ring-olive-leaf/20"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-olive-leaf"
                  />
                </div>
                <div className="relative min-w-[190px]">
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort products"
                    className="w-full appearance-none rounded-xl border border-vanilla-cream bg-cornsilk px-4 py-3 pr-10 text-sm font-medium text-black-forest outline-none transition-all duration-300 focus:border-olive-leaf focus:ring-2 focus:ring-olive-leaf/20"
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ArrowUpDown
                    size={16}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-olive-leaf"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {loading ? (
            <p className="text-center text-olive-leaf">Loading products...</p>
          ) : error ? (
            <p className="text-center text-bad">
              Failed to load products: {error}
            </p>
          ) : (
            <>
              <div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {filtered.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
                {filtered.length === 0 && (
                  <p className="col-span-full text-center opacity-70">
                    No products found.
                  </p>
                )}
              </div>

              {(hasMore || loadingMore) && (
                <div className="mt-12 text-center">
                  <Button
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="bg-copperwood font-semibold text-white hover:bg-olive-leaf"
                  >
                    {loadingMore ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 size={18} className="animate-spin" /> Loading…
                      </span>
                    ) : (
                      `Load more (${products.length} of ${total} shown)`
                    )}
                  </Button>
                </div>
              )}
              {!hasMore && !loadingMore && total > 0 && (
                <p className="mt-12 text-center text-sm text-olive-leaf/60">
                  Showing all {total} products
                </p>
              )}
            </>
          )}
        </Container>
      </main>
    </>
  );
};

export default ProductsPage;
