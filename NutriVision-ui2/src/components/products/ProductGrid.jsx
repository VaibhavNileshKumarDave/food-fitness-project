import { useMemo } from "react";
import products from "../data/products";
import ProductCard from "./ProductCard";

const ProductGrid = ({
  search,
  category,
}) => {

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {

      const matchSearch =
        product.name
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchCategory =
        category === "All" ||
        product.category === category;

      return matchSearch && matchCategory;

    });
  }, [search, category]);

  return (
    <div className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-3">

      {filteredProducts.map((product) => (

        <ProductCard
          key={product.id}
          product={product}
        />

      ))}

      {filteredProducts.length === 0 && (
        <p className="col-span-full text-center opacity-70">
          No products found.
        </p>
      )}

    </div>
  );
};

export default ProductGrid;