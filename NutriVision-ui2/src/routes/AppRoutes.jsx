import { Routes, Route } from "react-router-dom";

import Layout from "../components/layout/Layout";
import LandingPage from "../pages/LandingPage";
import ScanPage from "../pages/ScanPage";
import AddProductPage from "../pages/AddProductPage";
import ProductsPage from "../pages/ProductsPage";
import ProductDetailsPage from "../pages/ProductDetailsPage";
import EditProductPage from "../pages/EditProductPage";
import AboutPage from "../pages/AboutPage";
import RecommendationsPage from "../pages/RecommendationsPage";
import WorkoutRecommendationPage from "../pages/WorkoutRecommendationPage";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import SupervisorApplyPage from "../pages/SupervisorApplyPage";
import ProfilePage from "../pages/ProfilePage";
import SupervisorDashboard from "../pages/SupervisorDashboard";
import AdminDashboard from "../pages/AdminDashboard";
import { ProtectedRoute, RoleRoute } from "../components/auth/Auth";

const AppRoutes = () => {
  return (
    <Routes>
      {/*
        Persistent shell — Navbar & Footer mount ONCE via <Layout /> and stay
        mounted for the whole session. Switching tabs only swaps the page
        content below them, so they never re-fetch on navigation.
      */}
      <Route element={<Layout />}>
        {/* Public — browsing, scanning & AI recommendations stay open */}
        <Route path="/" element={<LandingPage />} />
      <Route path="/scan" element={<ScanPage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/products/:id" element={<ProductDetailsPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/recommendations" element={<RecommendationsPage />} />
      <Route path="/workout" element={<WorkoutRecommendationPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/apply-supervisor" element={<SupervisorApplyPage />} />

      {/* Login required — adding / updating products, profile */}
      <Route
        path="/add"
        element={
          <ProtectedRoute>
            <AddProductPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/products/:id/edit"
        element={
          <ProtectedRoute>
            <EditProductPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Supervisors + administrators */}
      <Route
        path="/review"
        element={
          <RoleRoute roles={["supervisor", "administrator"]}>
            <SupervisorDashboard />
          </RoleRoute>
        }
      />

      {/* Administrators only */}
      <Route
        path="/admin"
        element={
          <RoleRoute roles={["administrator"]}>
            <AdminDashboard />
          </RoleRoute>
        }
      />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
