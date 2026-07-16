import { Routes, Route } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import ProductsPage from "./pages/ProductsPage";

function App() {
  return (
  <Routes>

    <Route
      path="/"
      element={<LandingPage />}
    />

    <Route
      path="/products"
      element={<ProductsPage />}
    />

  </Routes>
);
}

export default App;