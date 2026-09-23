import { useState } from "react";
import { motion } from "framer-motion";
import { Dumbbell, Flame, HeartPulse, Zap, Loader2, Trophy, Target, Calendar } from "lucide-react";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { getWorkoutRecommendation } from "../services/api";

const inputClass = "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-3 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";
const labelClass = "text-sm font-semibold text-black-forest mb-1";

const genders = ["Male", "Female"];
const activityLevels = ["Sedentary", "Lightly Active", "Active", "Very Active"];
const fitnessGoals = ["Weight Loss", "Muscle Gain", "Maintenance", "Flexibility"];
const intensities = ["Low", "Medium", "High"];

const initialForm = {
  Age: "",
  Gender: "Male",
  Height_cm: "",
  Weight_kg: "",
  Activity_Level: "Sedentary",
  Fitness_Goal: "Weight Loss",
  Intensity: "Medium",
  Frequency_Per_Week: "4",
  Experience_Level: "1",
  Duration_Minutes: "45",
  Medical_Condition: "None",
};

const workoutIcons = {
  Cardio: <HeartPulse size={24} className="text-copperwood" />,
  HIIT: <Flame size={24} className="text-bad" />,
  Strength: <Dumbbell size={24} className="text-olive-leaf" />,
  Yoga: <Zap size={24} className="text-warn" />,
};

const WorkoutRecommendationPage = () => {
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

    const payload = {
      Age: Number(form.Age),
      Gender: form.Gender,
      Height_cm: Number(form.Height_cm),
      Weight_kg: Number(form.Weight_kg),
      Activity_Level: form.Activity_Level,
      Fitness_Goal: form.Fitness_Goal,
      Intensity: form.Intensity,
      Frequency_Per_Week: Number(form.Frequency_Per_Week),
      Experience_Level: Number(form.Experience_Level),
      Duration_Minutes: Number(form.Duration_Minutes),
      Medical_Condition: form.Medical_Condition,
    };

    try {
      const res = await getWorkoutRecommendation(payload);
      if (res.status === "error") {
        throw new Error(res.message);
      }
      setResult(res);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getBMI = () => {
    if (!form.Height_cm || !form.Weight_kg) return null;
    const h = Number(form.Height_cm) / 100;
    const w = Number(form.Weight_kg);
    return (w / (h * h)).toFixed(1);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-porcelain">
      <Container className="pb-16 sm:pt-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-8">
            <div className="rounded-2xl bg-copperwood/10 p-3">
              <Dumbbell size={28} className="text-copperwood" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-black-forest">AI Workout Recommendation</h1>
              <p className="text-olive-leaf/70">Get personalized workout plans based on your profile & goals</p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Form Panel */}
            <div className="lg:col-span-1">
              <div className="surface-card sticky top-28">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="rounded-xl bg-cornsilk/50 p-4 border border-vanilla-cream">
                    <h3 className="font-semibold text-black-forest mb-3 flex items-center gap-2">
                      <Target size={18} className="text-olive-leaf" /> Your Profile
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelClass}>Age *</label>
                        <input type="number" className={inputClass} placeholder="24" value={form.Age} onChange={update("Age")} required min={10} max={100} />
                      </div>
                      <div>
                        <label className={labelClass}>Gender *</label>
                        <select className={inputClass} value={form.Gender} onChange={update("Gender")}>
                          {genders.map((g) => <option key={g} value={g}>{g}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Height (cm) *</label>
                        <input type="number" className={inputClass} placeholder="178" value={form.Height_cm} onChange={update("Height_cm")} required min={100} max={250} />
                      </div>
                      <div>
                        <label className={labelClass}>Weight (kg) *</label>
                        <input type="number" className={inputClass} placeholder="92" value={form.Weight_kg} onChange={update("Weight_kg")} required min={20} max={300} step="0.1" />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-cornsilk/50 p-4 border border-vanilla-cream">
                    <h3 className="font-semibold text-black-forest mb-3 flex items-center gap-2">
                      <Flame size={18} className="text-copperwood" /> Workout Preferences
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <label className={labelClass}>Activity Level *</label>
                        <select className={inputClass} value={form.Activity_Level} onChange={update("Activity_Level")}>
                          {activityLevels.map((a) => <option key={a} value={a}>{a}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Fitness Goal *</label>
                        <select className={inputClass} value={form.Fitness_Goal} onChange={update("Fitness_Goal")}>
                          {fitnessGoals.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Intensity *</label>
                        <select className={inputClass} value={form.Intensity} onChange={update("Intensity")}>
                          {intensities.map((i) => <option key={i} value={i}>{i}</option>)}
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Days/Week *</label>
                          <input type="number" className={inputClass} placeholder="4" value={form.Frequency_Per_Week} onChange={update("Frequency_Per_Week")} required min={1} max={14} />
                        </div>
                        <div>
                          <label className={labelClass}>Duration (min) *</label>
                          <input type="number" className={inputClass} placeholder="45" value={form.Duration_Minutes} onChange={update("Duration_Minutes")} required min={5} max={240} />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>Experience (years)</label>
                        <input type="number" className={inputClass} placeholder="1" value={form.Experience_Level} onChange={update("Experience_Level")} min={0} max={20} />
                      </div>
                      <div>
                        <label className={labelClass}>Medical Condition</label>
                        <select className={inputClass} value={form.Medical_Condition} onChange={update("Medical_Condition")}>
                          <option value="None">None</option>
                          <option value="Diabetes">Diabetes</option>
                          <option value="Hypertension">Hypertension</option>
                          <option value="Joint Pain">Joint Pain</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {getBMI() && (
                    <div className="rounded-xl bg-olive-leaf/5 p-4 border border-olive-leaf/20">
                      <p className="text-sm text-olive-leaf">
                        <strong>Your BMI:</strong> {getBMI()}
                        <span className="ml-3 text-olive-leaf/70">({getBMI() < 18.5 ? "Underweight" : getBMI() < 25 ? "Normal" : getBMI() < 30 ? "Overweight" : "Obese"})</span>
                      </p>
                    </div>
                  )}

                  {error && (
                    <div className="rounded-xl bg-bad/10 p-4 border border-bad/20 text-bad text-sm">
                      {error}
                    </div>
                  )}

                  <Button type="submit" disabled={loading} className="w-full bg-copperwood font-bold text-white hover:bg-olive-leaf py-3">
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 size={18} className="animate-spin" /> Analyzing...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <Dumbbell size={18} /> Get Workout Plan
                      </span>
                    )}
                  </Button>
                </form>
              </div>
            </div>

            {/* Results Panel */}
            <div className="lg:col-span-2">
              {result ? (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
                  {/* Primary Recommendation */}
                  <div className="rounded-3xl bg-gradient-to-br from-copperwood via-olive-leaf to-black-forest p-8 text-white shadow-xl">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium mb-3">
                          <Trophy size={16} /> Recommended Workout
                        </span>
                        <h2 className="text-4xl font-bold mb-2">{result.recommended_workout}</h2>
                        <p className="text-cornsilk/80 text-lg">{result.reason?.[0] || "Based on your profile analysis"}</p>
                      </div>
                      <div className="flex-shrink-0">
                        <div className="w-24 h-24 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-sm">
                          {workoutIcons[result.recommended_workout] || <Dumbbell size={48} className="text-white" />}
                        </div>
                      </div>
                    </div>
                    <div className="mt-6 grid grid-cols-2 gap-4 text-center">
                      <div className="rounded-xl bg-white/10 p-4">
                        <p className="text-2xl font-bold">{result.estimated_calories}</p>
                        <p className="text-cornsilk/70 text-sm">Est. Calories Burned</p>
                      </div>
                      <div className="rounded-xl bg-white/10 p-4">
                        <p className="text-2xl font-bold">{form.Frequency_Per_Week}x/week</p>
                        <p className="text-cornsilk/70 text-sm">Frequency</p>
                      </div>
                    </div>
                  </div>

                  {/* All Predictions */}
                  <div className="surface-card">
                    <h3 className="text-xl font-bold text-black-forest mb-4 flex items-center gap-2">
                      <Target size={22} className="text-olive-leaf" /> All Workout Predictions
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {result.all_predictions?.map((pred, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: i * 0.1 }}
                          className={`rounded-2xl p-5 border-2 transition-all ${
                            pred.workout === result.recommended_workout
                              ? "border-copperwood bg-copperwood/5"
                              : "border-vanilla-cream hover:border-olive-leaf/50"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-cornsilk flex items-center justify-center">
                                {workoutIcons[pred.workout] || <Dumbbell size={24} />}
                              </div>
                              <div>
                                <p className="font-bold text-black-forest text-lg">{pred.workout}</p>
                                <p className="text-sm text-olive-leaf/60">
                                  {pred.workout === result.recommended_workout ? "✓ Top Match" : "Alternative"}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-black-forest">{pred.confidence.toFixed(1)}%</p>
                              <p className="text-xs text-olive-leaf/60">Confidence</p>
                            </div>
                          </div>
                          <div className="mt-3 h-2 bg-vanilla-cream rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pred.confidence}%` }}
                              transition={{ duration: 0.8, delay: 0.3 + i * 0.1 }}
                              className="h-full bg-gradient-to-r from-copperwood to-olive-leaf rounded-full"
                            />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  {/* Reasoning */}
                  <div className="surface-card">
                    <h3 className="text-xl font-bold text-black-forest mb-4 flex items-center gap-2">
                      <Target size={22} className="text-olive-leaf" /> Why This Recommendation?
                    </h3>
                    <ul className="space-y-2">
                      {result.reason?.map((r, i) => (
                        <li key={i} className="flex items-start gap-3 p-3 rounded-xl bg-cornsilk/50 border border-vanilla-cream">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-olive-leaf/10 flex items-center justify-center">
                            <Target size={16} className="text-olive-leaf" />
                          </div>
                          <p className="text-olive-leaf/80">{r}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Workout Schedule Preview */}
                  <div className="surface-card">
                    <h3 className="text-xl font-bold text-black-forest mb-4 flex items-center gap-2">
                      <Calendar size={22} className="text-olive-leaf" /> Weekly Schedule Preview
                    </h3>
                    <div className="grid grid-cols-7 gap-2">
                      {Array.from({ length: 7 }, (_, i) => i + 1).map((day) => (
                        <div
                          key={day}
                          className={`aspect-square rounded-xl flex flex-col items-center justify-center text-center p-2 transition-all ${
                            day <= Number(form.Frequency_Per_Week)
                              ? "bg-copperwood/10 border-2 border-copperwood"
                              : "bg-vanilla-cream/50 border border-vanilla-cream"
                          }`}
                        >
                          <p className={`text-sm font-bold ${day <= Number(form.Frequency_Per_Week) ? "text-copperwood" : "text-olive-leaf/50"}`}>
                            Day {day}
                          </p>
                          <p className={`text-xs ${day <= Number(form.Frequency_Per_Week) ? "text-copperwood/80" : "text-olive-leaf/40"}`}>
                            {day <= Number(form.Frequency_Per_Week)
                              ? `${result.recommended_workout}<br/>${form.Duration_Minutes} min`
                              : "Rest"}
                          </p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-4 text-sm text-olive-leaf/60 text-center">
                      {form.Frequency_Per_Week} workout days • {7 - Number(form.Frequency_Per_Week)} rest days
                    </p>
                  </div>

                  {/* Model Info */}
                  <div className="rounded-xl bg-cornsilk/50 p-4 border border-vanilla-cream text-sm text-olive-leaf/60 text-center">
                    Model: {result.model_version || "v1.0"} • Confidence: {result.all_predictions?.[0]?.confidence?.toFixed(1)}%
                  </div>
                </motion.div>
              ) : (
                <div className="surface-card h-full min-h-[500px] flex flex-col items-center justify-center text-center">
                  <div className="w-24 h-24 rounded-2xl bg-cornsilk flex items-center justify-center mb-6">
                    <Dumbbell size={48} className="text-olive-leaf/50" />
                  </div>
                  <h3 className="text-2xl font-bold text-black-forest mb-2">Your Workout Plan Awaits</h3>
                  <p className="text-olive-leaf/60 max-w-md mx-auto mb-6">
                    Fill in your profile on the left and get AI-powered workout recommendations tailored to your goals, fitness level, and schedule.
                  </p>
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="rounded-xl bg-cornsilk p-4 border border-vanilla-cream">
                      <p className="text-3xl font-bold text-copperwood">4</p>
                      <p className="text-sm text-olive-leaf/60">Workout Types</p>
                    </div>
                    <div className="rounded-xl bg-cornsilk p-4 border border-vanilla-cream">
                      <p className="text-3xl font-bold text-olive-leaf">ML</p>
                      <p className="text-sm text-olive-leaf/60">Powered</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </Container>
    </div>
  );
};

export default WorkoutRecommendationPage;