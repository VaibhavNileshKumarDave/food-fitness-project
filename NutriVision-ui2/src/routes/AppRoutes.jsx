import { Routes, Route } from "react-router-dom";

import LandingPage from "../pages/LandingPage";
import ScanPage from "../pages/ScanPage";
import AddProductPage from "../pages/AddProductPage";
import ProductsPage from "../pages/ProductsPage";
import ProductDetailsPage from "../pages/ProductDetailsPage";
import EditProductPage from "../pages/EditProductPage";
import AboutPage from "../pages/AboutPage";
import RecommendationsPage from "../pages/RecommendationsPage";
const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/scan" element={<ScanPage />} />
      <Route path="/add" element={<AddProductPage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/products/:id" element={<ProductDetailsPage />} />
      <Route path="/products/:id/edit" element={<EditProductPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/recommendations" element={<RecommendationsPage />} />
    </Routes>
  );
};

export default AppRoutes;
