import { Link } from "react-router-dom";

/** A product card used in lists (recent / top / search results) */
export default function ProductCard({ product }) {
  const score = product?.scores?.overall ?? product?.analysis?.score ?? 0;
  const img = product?.imageUrl;

  // Score → semantic palette colour (mirrors ScoreBadge's traffic-light logic)
  const scoreBg =
    score >= 55
      ? "var(--color-olive-leaf)" // good → green
      : score >= 40
      ? "var(--color-warn)"       // moderate → amber
      : "var(--color-bad)";       // low → terracotta red

  return (
    <Link
      to={`/products/${product._id}`}
      className="group flex flex-col overflow-hidden rounded-3xl bg-white p-4 shadow-sm ring-1 ring-vanilla-cream transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:ring-sunlit-clay"
    >
      {/* Image Section */}
      <div className="relative mb-4 h-40 overflow-hidden rounded-2xl bg-cornsilk">
        {img ? (
          <img
            src={img}
            alt={product.name}
            className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-olive-leaf/30">
            <span className="text-5xl">🥦</span>
          </div>
        )}
      </div>

      {/* Info & Score Section */}
      <div className="flex flex-grow items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h5 className="truncate text-base font-bold text-black-forest">
            {product.name}
          </h5>
          {product.brand && (
            <p className="truncate text-sm text-olive-leaf/80">
              {product.brand}
            </p>
          )}
        </div>

        {/* Score Badge */}
        <div
          className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl text-lg font-extrabold text-white shadow-md transition-transform duration-300 group-hover:scale-110"
          style={{ backgroundColor: scoreBg }}
        >
          {score}
        </div>
      </div>

      {/* Category Tag */}
      {product.category && (
        <span className="mt-4 inline-block w-fit rounded-full bg-pearl-beige px-3 py-1 text-xs font-semibold text-olive-leaf capitalize">
          {product.category}
        </span>
      )}
    </Link>
  );
}
