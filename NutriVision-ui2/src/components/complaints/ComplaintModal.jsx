import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Mail, User, AlertCircle, Bug, Lightbulb, Flag, HelpCircle } from "lucide-react";
import useAuthStore from "../../store/authStore";
import { raiseComplaint } from "../../services/api";
import Button from "../ui/Button";

/**
 * @typedef {Object} ComplaintModalProps
 * @property {boolean} isOpen
 * @property {() => void} onClose
 * @property {Object} [initialData]
 * @property {string} [initialData.category] - "ingredient_issue" | "wrong_data" | "bug" | "feature_request" | "update_rejected" | "delete_request" | "supervisor_issue" | "other"
 * @property {string} [initialData.title]
 * @property {string} [initialData.description]
 * @property {string} [initialData.relatedProduct]
 * @property {string} [initialData.relatedIngredient]
 * @property {() => void} [onSuccess]
 */

const categoryOptions = [
  { value: "ingredient_issue", label: "Ingredient Issue", icon: <AlertCircle size={16} />, description: "Wrong classification, missing ingredient, incorrect severity" },
  { value: "wrong_data", label: "Wrong Product Data", icon: <Flag size={16} />, description: "Incorrect nutrition facts, ingredients, or analysis" },
  { value: "bug", label: "Bug / Technical Issue", icon: <Bug size={16} />, description: "App crash, scan not working, search broken" },
  { value: "feature_request", label: "Feature Request", icon: <Lightbulb size={16} />, description: "Suggest new feature or improvement" },
  { value: "update_rejected", label: "Update Rejected", icon: <Flag size={16} />, description: "My product update was rejected unfairly" },
  { value: "delete_request", label: "Delete Request", icon: <Flag size={16} />, description: "Request to delete a product" },
  { value: "supervisor_issue", label: "Supervisor Issue", icon: <User size={16} />, description: "Problem with a supervisor's decision" },
  { value: "other", label: "Other", icon: <HelpCircle size={16} />, description: "Anything else" },
];

const categoryIcons = {
  ingredient_issue: AlertCircle,
  wrong_data: Flag,
  bug: Bug,
  feature_request: Lightbulb,
  update_rejected: Flag,
  delete_request: Flag,
  supervisor_issue: User,
  other: HelpCircle,
};

export const ComplaintModal = ({ isOpen, onClose, initialData = {}, onSuccess }) => {
  const { user } = useAuthStore();
  const [category, setCategory] = useState(initialData.category || "ingredient_issue");
  const [title, setTitle] = useState(initialData.title || "");
  const [description, setDescription] = useState(initialData.description || "");
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const titleRef = useRef(null);
  const descRef = useRef(null);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCategory(initialData.category || "ingredient_issue");
      setTitle(initialData.title || "");
      setDescription(initialData.description || "");
      setGuestName("");
      setGuestEmail("");
      setError("");
      setSubmitError("");
      // Focus title input after animation
      setTimeout(() => titleRef.current?.focus(), 100);
    } else {
      setCategory("ingredient_issue");
      setTitle("");
      setDescription("");
      setGuestName("");
      setGuestEmail("");
      setError("");
      setSubmitError("");
    }
  }, [isOpen, initialData]);

  // Auto-generate title from ingredient if category is ingredient_issue
  useEffect(() => {
    if (initialData.relatedIngredient && category === "ingredient_issue" && !title) {
      setTitle(`${initialData.relatedIngredient} complaint`);
    }
  }, [initialData.relatedIngredient, category, title]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setError("");

    if (title.trim().length < 3) {
      setSubmitError("Title must be at least 3 characters");
      return;
    }
    if (description.trim().length < 10) {
      setSubmitError("Description must be at least 10 characters");
      return;
    }

    if (!user) {
      const nameErr = guestName.trim().length < 2 ? "Name must be at least 2 characters" : "";
      const emailErr = !guestEmail.includes("@") ? "Valid email required" : "";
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

  const CategoryIcon = categoryIcons[category] || HelpCircle;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="complaint-modal-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-vanilla-cream">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-bad/10 text-bad">
                <CategoryIcon size={20} />
              </div>
              <div>
                <h2 id="complaint-modal-title" className="text-lg font-bold text-black-forest">Raise a Complaint</h2>
                <p className="text-xs text-olive-leaf/60">Help us improve NutriVision</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-olive-leaf/60 hover:bg-cornsilk hover:text-bad transition-colors"
              aria-label="Close"
            >
              <X size={20} />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Category Selector */}
            <div>
              <label className="block text-sm font-medium text-black-forest mb-2">Category</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {categoryOptions.map((cat) => (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setCategory(cat.value)}
                    className={`relative rounded-xl border-2 p-3 text-left transition-all ${
                      category === cat.value
                        ? "border-sunlit-clay bg-sunlit-clay/5"
                        : "border-vanilla-cream hover:border-sunlit-clay/50"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                        category === cat.value ? "bg-sunlit-clay text-white" : "bg-cornsilk text-olive-leaf/70"
                      }`}>
                        {cat.icon}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-black-forest">{cat.label}</p>
                    <p className="text-[11px] text-faint mt-1 line-clamp-2">{cat.description}</p>
                    {category === cat.value && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-sunlit-clay flex items-center justify-center"
                      >
                        <X size={10} className="text-white" />
                      </motion.div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Guest fields (if not logged in) */}
            {!user && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Your Name *</span>
                    <input
                      type="text"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Email *</span>
                    <input
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="john@example.com"
                      className="w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30"
                    />
                  </label>
                </div>
              </motion.div>
            )}

            {/* Title */}
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-black-forest">Title *</span>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={initialData.relatedIngredient ? `${initialData.relatedIngredient} complaint` : "Brief summary of the issue"}
                className="w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30"
                maxLength={200}
              />
            </label>

            {/* Description */}
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-black-forest">Description *</span>
              <textarea
                ref={descRef}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue in detail..."
                rows={4}
                className="w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30 resize-none"
                maxLength={5000}
              />
              <p className="mt-1 text-xs text-faint text-right">{description.length}/5000</p>
            </label>

            {/* Context info */}
            {(initialData.relatedProduct || initialData.relatedIngredient) && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-cornsilk/50 p-3 text-sm"
              >
                <p className="font-medium text-black-forest mb-1">Related to:</p>
                <div className="flex flex-wrap gap-2">
                  {initialData.relatedProduct && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-copperwood/15 px-2.5 py-1 text-xs font-medium text-copperwood">
                      Product: {initialData.relatedProduct}
                    </span>
                  )}
                  {initialData.relatedIngredient && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-olive-leaf/15 px-2.5 py-1 text-xs font-medium text-olive-leaf">
                      Ingredient: {initialData.relatedIngredient}
                    </span>
                  )}
                </div>
              </motion.div>
            )}

            {/* Errors */}
            {(error || submitError) && (
              <motion.p
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl bg-bad/10 px-4 py-3 text-sm font-medium text-bad ring-1 ring-bad/25"
              >
                {submitError || error}
              </motion.p>
            )}

            {/* Submit */}
            <Button
              type="submit"
              className="w-full bg-olive-leaf py-3 font-bold text-white hover:bg-black-forest disabled:opacity-50"
              disabled={loading}
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Submitting...
                </>
              ) : (
                "Submit Complaint"
              )}
            </Button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ComplaintModal;