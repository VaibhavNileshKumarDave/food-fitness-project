import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, LogIn } from "lucide-react";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import useAuthStore from "../store/authStore";
import { login } from "../services/api";

const inputClass =
  "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login(form);
      setAuth(res.user, res.token);
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || "Login failed.");
      setLoading(false);
    }
  };

  return (
    <>
      <main className="flex min-h-[calc(100vh-4rem)] items-center bg-porcelain px-4 pb-20">
        <Container className="max-w-md">
          <Link to="/" className="mb-6 flex items-center justify-center gap-3">
            <img src="/NutriVisionDark1.svg" alt="NutriVision" className="h-11 w-11" />
            <span className="font-main-headline text-2xl font-bold text-black-forest">
              Nutri<span className="text-copperwood">Vision</span>
            </span>
          </Link>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-vanilla-cream"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="rounded-xl bg-olive-leaf p-2 text-white">
                <LogIn size={22} />
              </div>
              <h2 className="text-2xl font-bold text-black-forest">Welcome back</h2>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-black-forest">Email</span>
                <input
                  type="email"
                  required
                  className={inputClass}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-black-forest">Password</span>
                <input
                  type="password"
                  required
                  className={inputClass}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </label>
              {error && (
                <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-olive-leaf py-3 font-bold text-white hover:bg-black-forest disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" /> Signing in…
                  </>
                ) : (
                  "Login"
                )}
              </Button>
            </form>
            <p className="mt-5 text-center text-sm text-olive-leaf/70">
              No account yet?{" "}
              <Link to="/register" className="font-bold text-copperwood hover:underline">
                Register
              </Link>
            </p>
          </motion.div>
        </Container>
      </main>
    </>
  );
};

export default LoginPage;
