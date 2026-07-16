import { useState } from "react";

import SearchBar from "../components/products/SearchBar";
import CategoryFilter from "../components/products/CategoryFilter";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import SectionHeader from "../components/ui/SectionHeader";
import ProductGrid from "../components/products/ProductGrid";

const ProductsPage = () => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  return (
    <>
      <Navbar />
      <main className="bg-porcelain pt-36 pb-24">
        <Container>
          <SectionHeader
            title="Products"
            subtitle="Explore healthier food products analyzed by NutriVision."
          />
          <SearchBar search={search} setSearch={setSearch} />
          <CategoryFilter selected={category} setSelected={setCategory} />
          <ProductGrid search={search} category={category} />
        </Container>
      </main>
      <Footer />
    </>
  );
};

export default ProductsPage;
