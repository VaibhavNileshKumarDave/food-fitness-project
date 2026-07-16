import { Link } from "react-router-dom";

/** A product card used in lists (recent / top / search results) */
export default function ProductCard({ product }) {
  const score = product?.scores?.overall ?? product?.analysis?.score ?? 0;
  const verdict = product?.verdict;
  const img = product?.imageUrl;

  return (
    <Link
      to={`/products/${product._id}`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white/80 p-4 shadow-sm ring-1 ring-vanilla-cream backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
    >
      <div className="relative mb-3 h-40 overflow-hidden rounded-2xl bg-gradient-to-br from-olive-leaf/5 to-copperwood/5">
        {img ? (
          <img
            src={img}
            alt={product.name}
            className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-olive-leaf/30">
            <span className="text-4xl">🍎</span>
          </div>
        )}
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h5 className="truncate font-semibold text-black-forest">{product.name}</h5>
          {product.brand && (
            <p className="truncate text-sm text-gray-500">{product.brand}</p>
          )}
        </div>
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
          style={{
            backgroundColor:
              verdict?.color || (score >= 55 ? "#606c38" : score >= 40 ? "#dda15e" : "#dc3232"),
          }}
        >
          {score}
        </div>
      </div>

      {product.category && (
        <span className="mt-2 inline-block w-fit rounded-full bg-cornsilk px-3 py-1 text-xs font-medium text-olive-leaf">
          {product.category}
        </span>
      )}
    </Link>
  );
}
