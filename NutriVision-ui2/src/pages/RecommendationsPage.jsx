import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dumbbell, Apple, Info, Loader2 } from "lucide-react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Container from "../components/ui/Container";
import { getGuestRecommendations } from "../services/api";

const inputClass = "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-3 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";
const labelClass = "text-sm font-semibold text-black-forest mb-1";

const goals = ["Weight Loss", "Weight Gain", "Maintain"];
const activityLevels = ["Sedentary", "Light", "Moderate", "Active", "Very Active"];
const diets = ["None", "Vegetarian", "Vegan", "High Protein"];
const exerciseLevels = ["Beginner", "Intermediate", "Advanced"];

const initialForm = {
  age: "",
  gender: "Male",
  height_cm: "",
  weight_kg: "",
  goal: "Weight Loss",
  activity_level: "Moderate",
  diet: "None",
  exercise_level: "Beginner",
  medical_conditions: "",
  allergies: "",
};

// Module-level so it keeps its identity between renders (defining it inside the
// page would remount the <select> on every keystroke).
const Select = ({ label, value, options, onChange }) => (
  <div>
    <label className={labelClass}>{label}</label>
    <select value={value} onChange={onChange} className={inputClass}>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  </div>
);

const RecommendationsPage = () => {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    const profile = {
      age: Number(form.age),
      gender: form.gender,
      height_cm: Number(form.height_cm),
      weight_kg: Number(form.weight_kg),
      goal: form.goal,
      activity_level: form.activity_level,
      diet: form.diet,
      exercise_level: form.exercise_level,
      medical_conditions: form.medical_conditions
        ? form.medical_conditions.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      allergies: form.allergies
        ? form.allergies.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
    };

    try {
      const res = await getGuestRecommendations(profile);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-porcelain">
      <Navbar />
      <Container className="pt-24 pb-16">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-black-forest mb-2">AI Recommendations</h1>
          <p className="text-muted mb-8">
            Tell us about yourself and get personalized exercise &amp; food recommendations.
          </p>

          <div className="surface-card mt-2 max-w-3xl">
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className={labelClass}>Age *</label>
              <input type="number" className={inputClass} placeholder="e.g. 25" value={form.age} onChange={update("age")} required min={1} max={120} />
            </div>
            <Select label="Gender *" value={form.gender} options={["Male", "Female", "Other"]} onChange={update("gender")} />
            <div>
              <label className={labelClass}>Height (cm) *</label>
              <input type="number" className={inputClass} placeholder="e.g. 175" value={form.height_cm} onChange={update("height_cm")} required min={50} max={300} step="0.1" />
            </div>
            <div>
              <label className={labelClass}>Weight (kg) *</label>
              <input type="number" className={inputClass} placeholder="e.g. 70" value={form.weight_kg} onChange={update("weight_kg")} required min={10} max={500} step="0.1" />
            </div>
            <Select label="Goal" value={form.goal} options={goals} onChange={update("goal")} />
            <Select label="Activity Level" value={form.activity_level} options={activityLevels} onChange={update("activity_level")} />
            <Select label="Diet Preference" value={form.diet} options={diets} onChange={update("diet")} />
            <Select label="Exercise Level" value={form.exercise_level} options={exerciseLevels} onChange={update("exercise_level")} />
            <div>
              <label className={labelClass}>Medical Conditions (comma separated)</label>
              <input type="text" className={inputClass} placeholder="e.g. Hypertension, Diabetes" value={form.medical_conditions} onChange={update("medical_conditions")} />
            </div>
            <div>
              <label className={labelClass}>Allergies (comma separated)</label>
              <input type="text" className={inputClass} placeholder="e.g. Peanut, Dairy" value={form.allergies} onChange={update("allergies")} />
            </div>

            <div className="md:col-span-2 mt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full md:w-auto hover:scale-105 active:scale-95 rounded-full px-10 py-3 font-semibold transition-all duration-300 bg-copperwood text-cornsilk hover:bg-olive-leaf hover:shadow-lg disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : <Info size={20} />}
                {loading ? "Analyzing..." : "Get Recommendations"}
              </button>
            </div>
          </form>
          </div>

          {error && (
            <div className="mt-6 p-4 rounded-xl bg-bad/10 border border-bad/25 text-bad">
              {error}
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-10 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl p-5 border border-vanilla-cream shadow-sm">
                    <p className="text-sm text-black-forest/60">BMI</p>
                    <p className="text-2xl font-bold text-black-forest">{result.user_summary.bmi}</p>
                    <p className="text-sm text-copperwood font-medium">{result.user_summary.bmi_category}</p>
                  </div>
                  <div className="bg-white rounded-2xl p-5 border border-vanilla-cream shadow-sm">
                    <p className="text-sm text-black-forest/60">Daily Calorie Target</p>
                    <p className="text-2xl font-bold text-black-forest">{result.user_summary.daily_calorie_target}</p>
                    <p className="text-sm text-black-forest/60">kcal</p>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-black-forest flex items-center gap-2 mb-4">
                    <Dumbbell size={22} className="text-copperwood" /> Exercise Plan
                  </h2>
                  <div className="bg-white rounded-2xl p-6 border border-vanilla-cream shadow-sm space-y-4">
                    {result.recommendations.exercises.routines?.length > 0 ? (
                      <div className="grid gap-3">
                        {result.recommendations.exercises.routines.map((ex, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-cornsilk/50">
                            <div className="w-2 h-2 rounded-full bg-copperwood mt-2 shrink-0" />
                            <div className="flex-1">
                              <p className="font-semibold text-black-forest">{ex.exercise}</p>
                              <p className="text-sm text-black-forest/60">{ex.type} &middot; {ex.duration} &middot; {ex.difficulty}</p>
                              {ex.equipment !== "None" && (
                                <p className="text-xs text-black-forest/50">Equipment: {ex.equipment}</p>
                              )}
                            </div>
                            {ex.estimated_calories_per_hour && (
                              <span className="text-sm font-medium text-copperwood shrink-0">
                                ~{ex.estimated_calories_per_hour} kcal/hr
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-black-forest/60">No exercise routines available for your profile.</p>
                    )}

                    {result.recommendations.exercises.modifications?.length > 0 && (
                      <div className="mt-4 p-4 rounded-xl bg-warn/10 border border-warn/25">
                        <p className="text-sm font-semibold text-warn mb-2">Modifications</p>
                        <ul className="list-disc list-inside text-sm text-warn space-y-1">
                          {result.recommendations.exercises.modifications.map((m, i) => <li key={i}>{m}</li>)}
                        </ul>
                      </div>
                    )}

                    {result.recommendations.exercises.experience_note && (
                      <p className="text-sm text-black-forest/70 italic">{result.recommendations.exercises.experience_note}</p>
                    )}
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-black-forest flex items-center gap-2 mb-4">
                    <Apple size={22} className="text-olive-leaf" /> Food Recommendations
                  </h2>
                  <div className="bg-white rounded-2xl p-6 border border-vanilla-cream shadow-sm">
                    {result.recommendations.products.alternatives?.length > 0 ? (
                      <div className="grid gap-3">
                        {result.recommendations.products.alternatives.map((item, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-cornsilk/50">
                            <div className="w-2 h-2 rounded-full bg-olive-leaf mt-2 shrink-0" />
                            <div>
                              <p className="font-semibold text-black-forest">{item.name}</p>
                              <p className="text-sm text-black-forest/60">{item.reason}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-black-forest/60">No food recommendations available for your profile.</p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </Container>
      <Footer />
    </div>
  );
};

export default RecommendationsPage;
