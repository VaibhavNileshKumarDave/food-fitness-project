import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import { AuthBoot } from "./components/auth/Auth";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthBoot>
      <App />
    </AuthBoot>
  </BrowserRouter>
);
