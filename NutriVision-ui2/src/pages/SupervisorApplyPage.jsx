import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, ShieldCheck, Send, CheckCircle2 } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { applySupervisor } from "../services/api";

const inputClass =
  "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

/**
 * Public supervisor application. Anyone (even without an account) can
 * apply — an administrator reviews it and accepts / denies.
 * Register page stays user-only; supervisors ONLY come through here.
 */
const SupervisorApplyPage = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    organization: "",
    experience: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await applySupervisor({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        organization: form.organization.trim() || undefined,
        experience: form.experience.trim() || undefined,
        message: form.message.trim(),
      });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.error || "Could not send application.");
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main className="flex min-h-screen items-center bg-porcelain px-4 pb-20 pt-28">
        <Container className="max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl bg-white p-8 shadow-sm ring-1 ring-vanilla-cream"
          >
            {sent ? (
              <div className="py-6 text-center">
                <CheckCircle2 size={48} className="mx-auto text-olive-leaf" />
                <h2 className="mt-4 text-2xl font-bold text-black-forest">Request sent!</h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-olive-leaf/70">
                  An administrator will review your application. If accepted, you can log
                  in with the email & password you just gave.
                </p>
                <Link to="/" className="mt-6 inline-block">
                  <Button className="bg-olive-leaf text-white hover:bg-black-forest">
                    Back to home
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-2 flex items-center gap-3">
                  <div className="rounded-xl bg-olive-leaf p-2 text-white">
                    <ShieldCheck size={22} />
                  </div>
                  <h2 className="text-2xl font-bold text-black-forest">Become a Supervisor</h2>
                </div>
                <p className="mb-6 text-sm text-olive-leaf/70">
                  Supervisors review community updates and keep product data clean.
                  Fill in your details — an administrator will accept or deny your request.
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-black-forest">Full name *</span>
                      <input required minLength={2} className={inputClass} value={form.name} onChange={set("name")} placeholder="Your name" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-black-forest">Email *</span>
                      <input required type="email" className={inputClass} value={form.email} onChange={set("email")} placeholder="you@example.com" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-black-forest">Password (min 6) *</span>
                      <input required minLength={6} type="password" className={inputClass} value={form.password} onChange={set("password")} placeholder="••••••••" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium text-black-forest">Confirm password *</span>
                      <input required type="password" className={inputClass} value={form.confirm} onChange={set("confirm")} placeholder="••••••••" />
                    </label>
                  </div>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Organization (optional)</span>
                    <input className={inputClass} value={form.organization} onChange={set("organization")} placeholder="College, company, community…" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Experience (optional)</span>
                    <textarea rows={2} className={`${inputClass} resize-none`} value={form.experience} onChange={set("experience")} placeholder="Nutrition background, past moderation work…" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Why do you want to be a supervisor? *</span>
                    <textarea required minLength={10} rows={3} className={`${inputClass} resize-none`} value={form.message} onChange={set("message")} placeholder="Tell the admins why you'd be a good fit…" />
                  </label>
                  {error && (
                    <p className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25">
                      {error}
                    </p>
                  )}
                  <Button
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 bg-olive-leaf py-3 font-bold text-white hover:bg-black-forest disabled:opacity-50"
                  >
                    {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                    {loading ? "Sending…" : "Send Request"}
                  </Button>
                </form>
                <p className="mt-5 text-center text-sm text-olive-leaf/70">
                  Just want a normal account?{" "}
                  <Link to="/register" className="font-bold text-copperwood hover:underline">
                    Register as user
                  </Link>
                </p>
              </>
            )}
          </motion.div>
        </Container>
      </main>
      <Footer />
    </>
  );
};

export default SupervisorApplyPage;
