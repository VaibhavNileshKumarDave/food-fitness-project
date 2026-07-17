import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Search, ChevronDown } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import SectionHeader from "../components/ui/SectionHeader";
import ProductCard from "../components/product/ProductCard";
import { getRecent } from "../services/api";

const ProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    getRecent()
      .then((res) => {
        setProducts(res.data || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const cats = new Set(products.map((p) => p.category).filter(Boolean));
    return ["All", ...cats];
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        !search ||
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.brand?.toLowerCase().includes(search.toLowerCase());
      const matchCategory =
        category === "All" || p.category === category;
      return matchSearch && matchCategory;
    });
  }, [search, category, products]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#f4f4f0] pt-28 pb-20">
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
            className="mb-10 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-[#e4e2c7] sm:p-6"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="relative max-w-md flex-1">
                <Search
                  size={20}
                  className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-full border border-[#e4e2c7] bg-[#fefae0] py-3 pl-14 pr-5 outline-none transition-all duration-300 focus:border-[#606c38]"
                />
              </div>
              <div className="relative min-w-[160px]">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-[#e4e2c7] bg-[#fefae0] px-4 py-3 pr-10 text-sm font-medium text-[#283618] outline-none transition-all duration-300 focus:border-[#606c38] focus:ring-2 focus:ring-[#606c38]/20"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#606c38]"
                />
              </div>
            </div>
          </motion.div>

          {loading ? (
            <p className="text-center text-[#606c38]">Loading products...</p>
          ) : error ? (
            <p className="text-center text-red-500">
              Failed to load products: {error}
            </p>
          ) : (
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
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
};

export default ProductsPage;
