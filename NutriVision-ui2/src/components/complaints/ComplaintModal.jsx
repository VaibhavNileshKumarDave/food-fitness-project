import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, User, AlertCircle, Bug, Lightbulb, Flag, HelpCircle, Check,
  Send, ShieldCheck, ChevronRight, Loader2,
} from "lucide-react";
import useAuthStore from "../../store/authStore";
import { raiseComplaint } from "../../services/api";
import Button from "../ui/Button";

/**
 * @typedef {Object} ComplaintModalProps
 * @property {boolean} isOpen
 * @property {() => void} onClose
 * @property {Object} [initialData]
 * @property {string} [initialData.category]
 * @property {string} [initialData.title]
 * @property {string} [initialData.description]
 * @property {string} [initialData.relatedProduct]
 * @property {string} [initialData.relatedIngredient]
 * @property {() => void} [onSuccess]
 */

const inputClass =
  "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const categoryOptions = [
  { value: "ingredient_issue", label: "Ingredient Issue", icon: AlertCircle, description: "Wrong classification or missing ingredient" },
  { value: "wrong_data", label: "Wrong Data", icon: Flag, description: "Incorrect nutrition facts or analysis" },
  { value: "bug", label: "Bug / Tech", icon: Bug, description: "Crash, scan or search not working" },
  { value: "feature_request", label: "Feature Request", icon: Lightbulb, description: "Suggest a new feature" },
  { value: "update_rejected", label: "Update Rejected", icon: ShieldCheck, description: "My product update was rejected" },
  { value: "delete_request", label: "Delete Request", icon: AlertCircle, description: "Request a product removal" },
  { value: "supervisor_issue", label: "Supervisor Issue", icon: User, description: "Problem with a decision" },
  { value: "other", label: "Other", icon: HelpCircle, description: "Anything else on your mind" },
];

export const ComplaintModal = ({ isOpen, onClose, initialData = {}, onSuccess }) => {
  const { user } = useAuthStore();
  const [category, setCategory] = useState(initialData.category || "ingredient_issue");
  const [title, setTitle] = useState(initialData.title || "");
  const [description, setDescription] = useState(initialData.description || "");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [touched, setTouched] = useState(false);
  const titleRef = useRef(null);

  const activeCat = categoryOptions.find((c) => c.value === category) || categoryOptions[0];
  const ActiveIcon = activeCat.icon;

  // Reset form whenever the modal opens or closes
  useEffect(() => {
    const reset = async () => {
      if (isOpen) {
        setCategory(initialData.category || "ingredient_issue");
        setTitle(initialData.title || "");
        setDescription(initialData.description || "");
        setGuestName("");
        setGuestEmail("");
        setSubmitError("");
        setTouched(false);
        setTimeout(() => titleRef.current?.focus(), 120);
      } else {
        setCategory("ingredient_issue");
        setTitle("");
        setDescription("");
        setGuestName("");
        setGuestEmail("");
        setSubmitError("");
        setTouched(false);
      }
    };
    reset();
  }, [isOpen, initialData]);

  // Auto-generate a title from the related ingredient
  useEffect(() => {
    const autofill = async () => {
      if (initialData.relatedIngredient && category === "ingredient_issue" && !title) {
        setTitle(`${initialData.relatedIngredient} complaint`);
      }
    };
    autofill();
  }, [initialData.relatedIngredient, category, title]);

  const titleError = touched && title.trim().length > 0 && title.trim().length < 3;
  const descError = touched && description.trim().length > 0 && description.trim().length < 10;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    setSubmitError("");

    if (title.trim().length < 3) {
      setSubmitError("Title must be at least 3 characters.");
      titleRef.current?.focus();
      return;
    }
    if (description.trim().length < 10) {
      setSubmitError("Description must be at least 10 characters.");
      return;
    }

    if (!user) {
      const nameErr = guestName.trim().length < 2 ? "Name must be at least 2 characters." : "";
      const emailErr = !guestEmail.includes("@") ? "A valid email is required." : "";
      if (nameErr || emailErr) {
        setSubmitError(nameErr || emailErr);
        return;
      }
    }

    setLoading(true);
    try {
      const payload = {
        subject: title.trim(),
        description: description.trim(),
        category,
      };

      if (initialData.relatedProduct) payload.relatedProduct = initialData.relatedProduct;
      if (initialData.relatedIngredient) payload.relatedIngredient = initialData.relatedIngredient;
      if (!user) {
        payload.guestName = guestName.trim();
        payload.guestEmail = guestEmail.trim().toLowerCase();
      }

      await raiseComplaint(payload);
      onSuccess?.();
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.error || "Failed to submit complaint. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-end justify-center bg-black-forest/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="complaint-modal-title"
      >
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 40, scale: 0.98 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-cornsilk shadow-2xl ring-1 ring-vanilla-cream sm:rounded-3xl"
        >
          {/* Header — gradient band that adapts to the chosen category */}
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-black-forest via-olive-leaf to-black-forest px-5 py-5 sm:px-7">
            <div className="absolute inset-0 opacity-20">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-sunlit-clay blur-3xl" />
              <div className="absolute -bottom-12 left-10 h-32 w-32 rounded-full bg-copperwood blur-3xl" />
            </div>

            <div className="relative flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-sunlit-clay ring-1 ring-white/15">
                  <ActiveIcon size={22} />
                </div>
                <div>
                  <h2
                    id="complaint-modal-title"
                    className="font-main-headline text-xl text-cornsilk sm:text-2xl"
                  >
                    Raise a Complaint
                  </h2>
                  <p className="text-xs text-cornsilk/70 sm:text-sm">
                    {user ? `Signed in as ${user.name}` : "Help us improve NutriVision"}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="rounded-xl p-2 text-cornsilk/70 transition-colors hover:bg-white/10 hover:text-cornsilk"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Scrollable body */}
          <form
            onSubmit={handleSubmit}
            className="flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-7"
          >
            {/* Category selector */}
            <fieldset>
              <legend className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-black-forest">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-olive-leaf/10 text-olive-leaf">
                  <ChevronRight size={13} />
                </span>
                Category <span className="text-bad">*</span>
              </legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {categoryOptions.map((cat) => {
                  const Icon = cat.icon;
                  const selected = category === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setCategory(cat.value)}
                      aria-pressed={selected}
                      className={`group relative rounded-2xl border-2 p-3 text-left transition-all duration-200 ${
                        selected
                          ? "border-sunlit-clay bg-sunlit-clay/10 shadow-sm"
                          : "border-vanilla-cream bg-white/40 hover:border-sunlit-clay/40 hover:bg-white"
                      }`}
                    >
                      <span
                        className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                          selected
                            ? "bg-sunlit-clay text-white"
                            : "bg-cornsilk text-olive-leaf/70 group-hover:text-olive-leaf"
                        }`}
                      >
                        <Icon size={16} />
                      </span>
                      <p className="text-xs font-bold leading-tight text-black-forest">
                        {cat.label}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-faint">
                        {cat.description}
                      </p>
                      {selected && (
                        <motion.span
                          layoutId="complaint-category-check"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-olive-leaf text-white ring-2 ring-cornsilk"
                        >
                          <Check size={11} strokeWidth={3} />
                        </motion.span>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Guest fields (only when logged out) */}
            <AnimatePresence>
              {!user && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="rounded-2xl bg-white/50 p-4 ring-1 ring-vanilla-cream">
                    <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-olive-leaf/70">
                      <User size={13} /> Not signed in — tell us who you are
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-black-forest">
                          Your Name <span className="text-bad">*</span>
                        </span>
                        <input
                          type="text"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="John Doe"
                          className={inputClass}
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-black-forest">
                          Email <span className="text-bad">*</span>
                        </span>
                        <input
                          type="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="john@example.com"
                          className={inputClass}
                        />
                      </label>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Title */}
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-black-forest">
                Title <span className="text-bad">*</span>
              </span>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  initialData.relatedIngredient
                    ? `${initialData.relatedIngredient} complaint`
                    : "Brief summary of the issue"
                }
                className={`${inputClass} ${titleError ? "border-bad ring-2 ring-bad/20" : ""}`}
                maxLength={200}
              />
              {titleError && (
                <span className="mt-1 block text-xs font-medium text-bad">
                  Title needs at least 3 characters.
                </span>
              )}
            </label>

            {/* Description */}
            <label className="block">
              <span className="mb-1.5 flex items-center justify-between text-sm font-medium text-black-forest">
                Description <span className="text-bad">*</span>
                <span
                  className={`text-xs tabular-nums ${
                    description.length > 4800 ? "font-semibold text-bad" : "text-faint"
                  }`}
                >
                  {description.length}/5000
                </span>
              </span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue in detail — what happened, what you expected, and any other context that helps us fix it."
                rows={4}
                className={`${inputClass} resize-none ${descError ? "border-bad ring-2 ring-bad/20" : ""}`}
                maxLength={5000}
              />
              {descError && (
                <span className="mt-1 block text-xs font-medium text-bad">
                  Description needs at least 10 characters.
                </span>
              )}
            </label>

            {/* Related context */}
            {(initialData.relatedProduct || initialData.relatedIngredient) && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-white/60 p-3.5 text-sm ring-1 ring-vanilla-cream"
              >
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-olive-leaf/70">
                  Related to
                </p>
                <div className="flex flex-wrap gap-2">
                  {initialData.relatedProduct && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-copperwood/15 px-3 py-1 text-xs font-semibold text-copperwood">
                      Product: {initialData.relatedProduct}
                    </span>
                  )}
                  {initialData.relatedIngredient && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-olive-leaf/15 px-3 py-1 text-xs font-semibold text-olive-leaf">
                      Ingredient: {initialData.relatedIngredient}
                    </span>
                  )}
                </div>
              </motion.div>
            )}

            {/* Error banner */}
            <AnimatePresence>
              {submitError && (
                <motion.p
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex items-start gap-2.5 rounded-2xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  {submitError}
                </motion.p>
              )}
            </AnimatePresence>
          </form>

          {/* Footer — sticky on mobile */}
          <div className="shrink-0 border-t border-vanilla-cream bg-white/70 px-5 py-4 backdrop-blur-sm sm:px-7">
            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={onClose}
                className="text-sm font-semibold text-olive-leaf/70 transition-colors hover:text-black-forest"
              >
                Cancel
              </button>
              <Button
                type="submit"
                disabled={loading}
                className="flex items-center justify-center gap-2 bg-olive-leaf px-6 py-3 font-bold text-white transition-colors hover:bg-black-forest disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Submit Complaint
                  </>
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ComplaintModal;
