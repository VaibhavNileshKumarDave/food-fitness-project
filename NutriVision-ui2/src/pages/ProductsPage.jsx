import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Plus, Trophy, History } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import ProductCard from "../components/product/ProductCard";
import { getRecent, getTop } from "../services/api";

const ProductsPage = () => {
  const [top, setTop] = useState([]);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getTop(), getRecent()])
      .then(([t, r]) => {
        setTop(t.data || []);
        setRecent(r.data || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-cornsilk pt-28 pb-20">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2>Products</h2>
              <p className="mt-2 text-gray-600">
                Browse the healthiest picks and the latest scans from our database.
              </p>
            </div>
            <Link to="/add">
              <Button className="flex items-center gap-2">
                <Plus size={16} /> Add Product
              </Button>
            </Link>
          </div>

          {loading ? (
            <div className="mt-20 flex justify-center text-olive-leaf">
              <Loader2 size={32} className="animate-spin" />
            </div>
          ) : (
            <div className="mt-10 space-y-14">
              <Section title="Top Rated" icon={<Trophy size={18} className="text-copperwood" />} items={top} />
              <Section title="Recently Scanned" icon={<History size={18} className="text-olive-leaf" />} items={recent} />
            </div>
          )}
        </Container>
      </main>
      <Footer />
    </>
  );
};

const Section = ({ title, icon, items }) => (
  <section>
    <h3 className="mb-5 flex items-center gap-2 text-black-forest">
      {icon} {title}
    </h3>
    {items.length === 0 ? (
      <p className="text-sm text-gray-500">No products yet.</p>
    ) : (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    )}
  </section>
);

export default ProductsPage;
