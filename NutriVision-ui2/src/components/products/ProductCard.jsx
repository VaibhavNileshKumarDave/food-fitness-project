const ProductCard = ({ product }) => {
  return (
    <div className="rounded-4xl bg-cornsilk p-5 shadow transition-all duration-300 hover:-translate-y-2 hover:shadow-xl">

      <img
        src={product.image}
        alt={product.name}
        className="mx-auto h-40 object-contain"
      />

      <h4 className="mt-5">
        {product.name}
      </h4>

      <p className="opacity-70">
        {product.brand}
      </p>

      <div className="mt-4 flex items-center justify-between">

        <span className="rounded-full bg-olive-leaf px-3 py-1 text-sm text-cornsilk">

          {product.score}/100

        </span>

        <button className="text-copperwood">
          View →
        </button>

      </div>

    </div>
  );
};

export default ProductCard;