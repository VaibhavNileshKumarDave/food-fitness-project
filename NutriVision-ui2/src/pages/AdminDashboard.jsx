import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Loader2, BarChart3, Users, ShieldCheck, Ticket, Search, X,
  Crown, TrendingUp, UserPlus, FlaskConical,
  Eye, Mail, Clock, Tag, User,
} from "lucide-react";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import { LineChart, BarChart, DoughnutChart } from "../components/charts/Charts";
import {
  getAdminAnalytics, getUsers, setUserStatus,
  getAllComplaints, handleComplaint,
  getSupervisorRequests, reviewSupervisorRequest,
  getIngredients, getIngredientStats, addIngredient, updateIngredient, deleteIngredient, reviewIngredient,
} from "../services/api";

const inputClass =
  "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const TABS = [
  { key: "overview", label: "Overview", icon: BarChart3 },
  { key: "ingredients", label: "Ingredients", icon: FlaskConical },
  { key: "supervisors", label: "Supervisors", icon: ShieldCheck },
  { key: "users", label: "Users", icon: Users },
  { key: "tickets", label: "Tickets", icon: Ticket },
  { key: "requests", label: "Supervisor Requests", icon: UserPlus },
];

const categoryLabels = {
  update_rejected: "Update Rejected",
  wrong_data: "Wrong Data",
  delete_request: "Delete Request",
  supervisor_issue: "Supervisor Issue",
  ingredient_issue: "Ingredient Issue",
  bug: "Bug",
  feature_request: "Feature Request",
  other: "Other",
};

const AdminDashboard = () => {
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // users tab
  const [users, setUsers] = useState([]);
  const [userQ, setUserQ] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userTotal, setUserTotal] = useState(0);

  // tickets tab
  const [tickets, setTickets] = useState([]);
  const [ticketStatus, setTicketStatus] = useState("");
  const [ticketCategory, setTicketCategory] = useState("");
  const [ticketIngredient, setTicketIngredient] = useState("");
  const [ticketStartDate, setTicketStartDate] = useState("");
  const [ticketEndDate, setTicketEndDate] = useState("");
  const [handling, setHandling] = useState(null);
  const [viewingTicket, setViewingTicket] = useState(null);
  const [staff, setStaff] = useState([]);
  const [hForm, setHForm] = useState({ status: "in_review", assignedTo: "", actionTaken: "", resolutionNote: "" });

  // supervisor applications tab
  const [supReqs, setSupReqs] = useState([]);
  const [supReqFilter, setSupReqFilter] = useState("pending");
  const [deciding, setDeciding] = useState(null);
  const [decNote, setDecNote] = useState("");

  // ingredients tab
  const [ingredients, setIngredients] = useState([]);
  const [ingredientStats, setIngredientStats] = useState(null);
  const [ingSearch, setIngSearch] = useState("");
  const [ingCategory, setIngCategory] = useState("");
  const [ingStatus, setIngStatus] = useState("");
  const [ingAdding, setIngAdding] = useState(false);
  const [ingForm, setIngForm] = useState({ name: "", category: "good", bonus: 5, penalty: 5, reason: "" });
  const [ingEditing, setIngEditing] = useState(null);
  const [ingEditForm, setIngEditForm] = useState({});

  const loadOverview = async () => {
    try {
      setData(await getAdminAnalytics());
    } catch {
      // ignore
    }
  };

  const loadUsers = async () => {
    try {
      const r = await getUsers({ q: userQ, role: userRole, limit: 50 });
      setUsers(r.data || []);
      setUserTotal(r.pagination?.total ?? 0);
    } catch {
      // ignore
    }
  };

  const loadTickets = async () => {
    try {
      const r = await getAllComplaints({
        status: ticketStatus || undefined,
        category: ticketCategory || undefined,
        ingredient: ticketIngredient || undefined,
        startDate: ticketStartDate || undefined,
        endDate: ticketEndDate || undefined,
        limit: 200,
      });
      setTickets(r.data || []);
    } catch {
      // ignore
    }
  };

  const loadSupReqs = async (status) => {
    try {
      const r = await getSupervisorRequests(status || undefined);
      setSupReqs(r.data || []);
    } catch {
      // ignore
    }
  };

  const loadIngredients = async () => {
    try {
      const [ing, stats] = await Promise.all([
        getIngredients({ search: ingSearch, category: ingCategory, status: ingStatus, limit: 200 }),
        getIngredientStats(),
      ]);
      setIngredients(ing.data || []);
      setIngredientStats(stats.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadOverview(), loadUsers(), loadTickets(), loadSupReqs("pending"), loadIngredients()]);
      try {
        const [sups, admins] = await Promise.all([
          getUsers({ role: "supervisor", limit: 100 }),
          getUsers({ role: "administrator", limit: 100 }),
        ]);
        setStaff([...(sups.data || []), ...(admins.data || [])]);
      } catch {
        // ignore
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      if (tab === "users") await loadUsers();
      if (tab === "tickets") await loadTickets();
      if (tab === "requests") await loadSupReqs(supReqFilter || undefined);
      if (tab === "ingredients") await loadIngredients();
    })();
  }, [tab, userQ, userRole, ticketStatus, ticketCategory, ticketIngredient, ticketStartDate, ticketEndDate, supReqFilter, ingSearch, ingCategory, ingStatus]);

  const changeRole = async (id, role) => {
    if (!window.confirm(`Change this user's role to "${role}"?`)) return;
    try {
      await setUserRole(id, role);
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const toggleActive = async (u) => {
    if (!window.confirm(`${u.isActive ? "Deactivate" : "Activate"} ${u.email}?`)) return;
    try {
      await setUserStatus(u._id, !u.isActive);
      await Promise.all([loadUsers(), loadOverview()]);
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const openHandle = (t) => {
    setHandling(t);
    setHForm({
      status: t.status === "open" ? "in_review" : t.status,
      assignedTo: t.assignedTo?._id || "",
      actionTaken: t.actionTaken || "",
      resolutionNote: t.resolutionNote || "",
    });
  };

  const submitHandle = async (e) => {
    e.preventDefault();
    try {
      await handleComplaint(handling._id, {
        status: hForm.status,
        assignedTo: hForm.assignedTo || null,
        actionTaken: hForm.actionTaken || null,
        resolutionNote: hForm.resolutionNote || null,
      });
      setHandling(null);
      await Promise.all([loadTickets(), loadOverview()]);
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const decideSupReq = async (decision) => {
    if (!deciding) return;
    try {
      const res = await reviewSupervisorRequest(deciding._id, {
        decision,
        note: decNote.trim() || undefined,
      });
      alert(res.message);
      setDeciding(null);
      setDecNote("");
      await Promise.all([loadSupReqs(supReqFilter || undefined), loadOverview(), loadUsers()]);
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const handleAddIngredient = async (e) => {
    e.preventDefault();
    setIngAdding(true);
    try {
      const payload = {
        name: ingForm.name.trim(),
        category: ingForm.category,
        reason: ingForm.reason.trim(),
      };
      if (ingForm.category === "good") {
        payload.bonus = ingForm.bonus;
      } else {
        payload.penalty = ingForm.penalty;
      }
      await addIngredient(payload);
      setIngForm({ name: "", category: "good", bonus: 5, penalty: 5, reason: "" });
      await loadIngredients();
      await loadOverview();
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    } finally {
      setIngAdding(false);
    }
  };

  const handleEditIngredient = async (name) => {
    try {
      await updateIngredient(name, ingEditForm);
      setIngEditing(null);
      await loadIngredients();
      await loadOverview();
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const handleDeleteIngredient = async (name) => {
    if (!window.confirm(`Delete ingredient "${name}"?`)) return;
    try {
      await deleteIngredient(name);
      await loadIngredients();
      await loadOverview();
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const handleReviewIngredient = async (name, decision) => {
    try {
      await reviewIngredient(name, { decision, note: "" });
      await loadIngredients();
      await loadOverview();
    } catch (err) {
      alert(err.response?.data?.error || "Failed.");
    }
  };

  const t = data?.totals;

  return (
    <>
      <main className="min-h-[calc(100vh-4rem)] bg-porcelain pb-20">
        <Container className="max-w-6xl">
          <h2 className="flex items-center gap-2 text-3xl font-bold text-black-forest">
            <Crown size={28} className="text-sunlit-clay" /> Administration
          </h2>
          <p className="mt-1 text-olive-leaf/70">
            Platform analysis, supervisor performance, user management, ingredient DB & complaint handling.
          </p>

          <div className="mt-6 flex w-fit flex-wrap gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-vanilla-cream">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all ${
                  tab === key ? "bg-olive-leaf text-white shadow-md" : "text-black-forest/60 hover:bg-cornsilk"
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>

          {loading && !data ? (
            <div className="mt-10 flex justify-center text-olive-leaf">
              <Loader2 size={30} className="animate-spin" />
            </div>
          ) : (
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
              {/* ── OVERVIEW ── */}
              {tab === "overview" && data && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Stat label="Total users" value={t.users} sub={`${t.usersByRole?.administrator || 0} admins • ${t.usersByRole?.supervisor || 0} supervisors • ${t.usersByRole?.user || 0} users`} />
                    <Stat label="Products" value={t.products} sub={`+${t.productsThisMonth} this month`} />
                    <Stat label="Pending reviews" value={t.pendingRequests} />
                    <Stat label="Open tickets" value={t.openComplaints} />
                  </div>
                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <Panel title="New users — last 30 days">
                      <LineChart chart={data.userGrowth30d} color="#b5651d" />
                    </Panel>
                    <Panel title="Products added — last 30 days">
                      <LineChart chart={data.productAdditions30d} />
                    </Panel>
                    <Panel title="Reviews per day — approved vs rejected">
                      <LineChart chart={data.reviewsDaily30d} />
                    </Panel>
                    <Panel title="Update requests by status">
                      <div className="mx-auto max-w-[280px]">
                        <DoughnutChart counts={data.requestsByStatus} />
                      </div>
                    </Panel>
                    <Panel title="Tickets by status">
                      <div className="mx-auto max-w-[280px]">
                        <DoughnutChart counts={data.complaintsByStatus} />
                      </div>
                    </Panel>
                    <Panel title="Tickets by category">
                      <BarChart
                        chart={{
                          labels: Object.keys(data.complaintsByCategory || {}),
                          datasets: [{ label: "Tickets", data: Object.values(data.complaintsByCategory || {}) }],
                        }}
                      />
                    </Panel>
                  </div>
                  <div className="mt-6 grid gap-6 lg:grid-cols-2">
                    <Panel title="Top contributors — products added">
                      <LeaderList
                        rows={(data.topContributors?.byProducts || []).map((u) => ({
                          name: u.name, sub: u.email, right: `${u.productsAdded} added`,
                        }))}
                      />
                    </Panel>
                    <Panel title="Top contributors — updates proposed">
                      <LeaderList
                        rows={(data.topContributors?.byRequests || []).map((u) => ({
                          name: u.name, sub: u.email, right: `${u.requestsMade} proposed`,
                        }))}
                      />
                    </Panel>
                  </div>
                </>
              )}

              {/* ── INGREDIENTS ── */}
              {tab === "ingredients" && (
                <>
                  {/* Add Ingredient Form */}
                  <Panel title="Add New Ingredient" className="mb-6">
                    <form onSubmit={handleAddIngredient} className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <input
                          placeholder="Ingredient name (e.g. maltodextrin)"
                          value={ingForm.name}
                          onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })}
                          className={inputClass}
                          required
                        />
                        <select
                          value={ingForm.category}
                          onChange={(e) => {
                            const cat = e.target.value;
                            setIngForm({ ...ingForm, category: cat });
                          }}
                          className={inputClass}
                        >
                          <option value="good">Good</option>
                          <option value="neutral">Neutral</option>
                          <option value="harmful">Harmful</option>
                          <option value="warning">Warning</option>
                        </select>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {ingForm.category === "good" ? (
                          <label className="block">
                            <span className="mb-1.5 block text-sm font-medium text-black-forest">Bonus (1-20)</span>
                            <input
                              type="number"
                              min="1" max="20" step="1"
                              value={ingForm.bonus}
                              onChange={(e) => setIngForm({ ...ingForm, bonus: parseInt(e.target.value) || 5 })}
                              className={inputClass}
                            />
                          </label>
                        ) : (
                          <label className="block">
                            <span className="mb-1.5 block text-sm font-medium text-black-forest">Penalty (1-20)</span>
                            <input
                              type="number"
                              min="1" max="20" step="1"
                              value={ingForm.penalty}
                              onChange={(e) => setIngForm({ ...ingForm, penalty: parseInt(e.target.value) || 5 })}
                              className={inputClass}
                            />
                          </label>
                        )}
                      </div>
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-black-forest">Reason *</span>
                        <textarea
                          rows={3}
                          required
                          placeholder="Why is this ingredient good/neutral/harmful?"
                          value={ingForm.reason}
                          onChange={(e) => setIngForm({ ...ingForm, reason: e.target.value })}
                          className={`${inputClass} resize-none`}
                        />
                      </label>
                      <Button
                        type="submit"
                        disabled={ingAdding}
                        className="w-full bg-olive-leaf font-bold text-white hover:bg-black-forest disabled:opacity-50"
                      >
                        {ingAdding ? "Adding..." : "Add Ingredient"}
                      </Button>
                    </form>
                  </Panel>

                  {/* Stats */}
                  {ingredientStats && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
                      <Stat label="Total Ingredients" value={ingredientStats.total} />
                      <Stat label="Good" value={ingredientStats.byCategory.good || 0} sub="positive for health" />
                      <Stat label="Neutral" value={ingredientStats.byCategory.neutral || 0} sub="context dependent" />
                      <Stat label="Harmful" value={ingredientStats.byCategory.harmful || 0} sub="negative for health" />
                    </div>
                  )}

                  {/* Ingredient Filters */}
                  <Panel title="Filter Ingredients" className="mb-6">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="relative flex-1 min-w-[200px]">
                        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-olive-leaf/50" />
                        <input
                          className={`${inputClass} pl-11`}
                          placeholder="Search ingredient name..."
                          value={ingSearch}
                          onChange={(e) => setIngSearch(e.target.value)}
                        />
                      </div>
                      <select className={`${inputClass} w-full sm:w-44`} value={ingCategory} onChange={(e) => setIngCategory(e.target.value)}>
                        <option value="">All categories</option>
                        <option value="good">Good</option>
                        <option value="neutral">Neutral</option>
                        <option value="harmful">Harmful</option>
                        <option value="warning">Warning</option>
                      </select>
                      <select className={`${inputClass} w-full sm:w-44`} value={ingStatus} onChange={(e) => setIngStatus(e.target.value)}>
                        <option value="">All statuses</option>
                        <option value="approved">Approved</option>
                        <option value="pending">Pending Review</option>
                        <option value="rejected">Rejected</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => { setIngSearch(""); setIngCategory(""); setIngStatus(""); }}
                        className="inline-flex h-[42px] items-center justify-center gap-1 rounded-xl border border-olive-leaf bg-white px-4 text-sm font-semibold text-black-forest transition-all duration-300 hover:scale-105 hover:bg-olive-leaf hover:text-white hover:shadow-lg active:scale-95"
                      >
                        <X size={16} /> Clear
                      </button>
                    </div>
                  </Panel>

                  {/* Ingredient List */}
                  <Panel title={`Ingredients (${ingredients.length})`}>
                    {ingredients.length === 0 ? (
                      <p className="text-sm text-olive-leaf/60">No ingredients match the filters.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-xs uppercase tracking-wide text-olive-leaf/60">
                              <Th>Ingredient</Th>
                              <Th>Category</Th>
                              <Th>Bonus/Penalty</Th>
                              <Th>Status</Th>
                              <Th>Added By</Th>
                              <Th>Actions</Th>
                            </tr>
                          </thead>
                          <tbody>
                            {ingredients.map((ing, i) => {
                              const meta = ing._meta || {};
                              const isPending = meta.status === "pending";
                              const isRejected = meta.status === "rejected";
                              return (
                                <tr key={i} className={`border-t border-vanilla-cream/60 ${isPending ? "bg-sunlit-clay/5" : ""} ${isRejected ? "bg-bad/5" : ""}`}>
                                  <Td>
                                    <span className="font-semibold text-black-forest capitalize">{ing.name}</span>
                                    <span className="block text-xs text-olive-leaf/60">{ing.reason}</span>
                                  </Td>
                                  <Td>
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold capitalize ring-1 ${
                                      ing.category === "good" ? "bg-good/15 text-good ring-good/30" :
                                      ing.category === "neutral" ? "bg-vanilla-cream text-neutral ring-vanilla-cream" :
                                      ing.category === "warning" ? "bg-warn/15 text-warn ring-warn/30" :
                                      "bg-bad/15 text-bad ring-bad/30"
                                    }`}>
                                      {ing.category}
                                    </span>
                                  </Td>
                                  <Td>
                                    {ing.category === "good"
                                      ? <span className="rounded-full bg-good/15 text-good px-2 py-0.5 text-xs font-bold">Bonus +{ing.bonus}</span>
                                      : <span className="rounded-full bg-bad/15 text-bad px-2 py-0.5 text-xs font-bold">Penalty -{ing.penalty}</span>
                                    }
                                  </Td>
                                  <Td>
                                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${
                                      meta.status === "approved" ? "bg-olive-leaf/10 text-olive-leaf ring-olive-leaf/25" :
                                      meta.status === "pending" ? "bg-sunlit-clay/15 text-black-forest ring-sunlit-clay/40" :
                                      "bg-bad/10 text-bad ring-bad/30"
                                    }`}>
                                      {meta.status || "approved"}
                                    </span>
                                  </Td>
                                  <Td className="text-xs text-olive-leaf/60">
                                    {meta.addedBy || "—"}
                                  </Td>
                                  <Td>
                                    <div className="flex items-center gap-1.5">
                                      {isPending && (
                                        <>
                                          <Button
                                            size="sm"
                                            className="bg-olive-leaf px-2 py-1 text-[11px] text-white hover:bg-black-forest"
                                            onClick={() => handleReviewIngredient(ing.name, "approve")}
                                          >
                                            Approve
                                          </Button>
                                          <Button
                                            size="sm"
                                            className="bg-bad px-2 py-1 text-[11px] text-white hover:opacity-90"
                                            onClick={() => handleReviewIngredient(ing.name, "reject")}
                                          >
                                            Reject
                                          </Button>
                                        </>
                                      )}
                                      {!isPending && (
                                        <Button
                                          size="sm"
                                          variant="secondary"
                                          className="px-2 py-1 text-[11px]"
                                          onClick={() => {
                                            setIngEditing(ing.name);
                                            setIngEditForm({
                                              category: ing.category,
                                              bonus: ing.bonus,
                                              penalty: ing.penalty,
                                              reason: ing.reason,
                                            });
                                          }}
                                        >
                                          Edit
                                        </Button>
                                      )}
                                      <Button
                                        size="sm"
                                        variant="secondary"
                                        className="px-2 py-1 text-[11px] text-bad hover:bg-bad/10"
                                        onClick={() => handleDeleteIngredient(ing.name)}
                                      >
                                        Delete
                                      </Button>
                                    </div>
                                  </Td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Panel>
                </>
              )}

              {/* ── SUPERVISORS ── */}
              {tab === "supervisors" && data && (
                <Panel title="Supervisor performance">
                  {(data.supervisorLeaderboard || []).length === 0 ? (
                    <p className="text-sm text-olive-leaf/60">No reviews done yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-xs uppercase tracking-wide text-olive-leaf/60">
                            <Th>Supervisor</Th><Th>Reviews</Th><Th>Approved</Th>
                            <Th>Rejected</Th><Th>Approval %</Th><Th>Avg. review time</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.supervisorLeaderboard.map((s, i) => (
                            <tr key={i} className="border-t border-vanilla-cream/60">
                              <Td>
                                <span className="font-semibold text-black-forest">{s.name}</span>
                                <span className="block text-xs text-olive-leaf/60">{s.email}</span>
                              </Td>
                              <Td bold>{s.reviews}</Td>
                              <Td><span className="text-olive-leaf">{s.approved}</span></Td>
                              <Td><span className="text-bad">{s.rejected}</span></Td>
                              <Td>{s.approvalRate}%</Td>
                              <Td>{s.avgReviewHours == null ? "—" : `${s.avgReviewHours}h`}</Td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Panel>
              )}

              {/* ── USERS ── */}
              {tab === "users" && (
                <Panel title={`All users (${userTotal})`}>
                  <div className="mb-4 flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-olive-leaf/50" />
                      <input
                        className={`${inputClass} pl-11`}
                        placeholder="Search name or email…"
                        value={userQ}
                        onChange={(e) => setUserQ(e.target.value)}
                      />
                    </div>
                    <select className={`${inputClass} sm:w-48`} value={userRole} onChange={(e) => setUserRole(e.target.value)}>
                      <option value="">All roles</option>
                      <option value="user">user</option>
                      <option value="supervisor">supervisor</option>
                      <option value="administrator">administrator</option>
                    </select>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase tracking-wide text-olive-leaf/60">
                          <Th>User</Th><Th>Role</Th><Th>Status</Th><Th>Joined</Th><Th>Actions</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u._id} className="border-t border-vanilla-cream/60">
                            <Td>
                              <span className="font-semibold text-black-forest">{u.name}</span>
                              <span className="block text-xs text-olive-leaf/60">{u.email}</span>
                            </Td>
                            <Td>
                              <select
                                value={u.role}
                                onChange={(e) => changeRole(u._id, e.target.value)}
                                className="rounded-lg border border-vanilla-cream bg-cornsilk/50 px-2 py-1 text-xs font-bold capitalize outline-none"
                              >
                                <option value="user">user</option>
                                <option value="supervisor">supervisor</option>
                                <option value="administrator">administrator</option>
                              </select>
                            </Td>
                            <Td>
                              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${u.isActive ? "bg-olive-leaf/10 text-olive-leaf ring-olive-leaf/25" : "bg-bad/10 text-bad ring-bad/25"}`}>
                                {u.isActive ? "active" : "blocked"}
                              </span>
                            </Td>
                            <Td>{new Date(u.createdAt).toLocaleDateString()}</Td>
                            <Td>
                              <button
                                onClick={() => toggleActive(u)}
                                className="text-xs font-bold text-copperwood hover:underline"
                              >
                                {u.isActive ? "Deactivate" : "Activate"}
                              </button>
                            </Td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              )}

              {/* ── TICKETS ── */}
              {tab === "tickets" && (
                <Panel title="Complaints & tickets">
                  {/* Filters */}
                  <div className="mb-4 flex flex-wrap gap-2">
                    {["", "open", "in_review", "resolved", "dismissed"].map((s) => (
                      <button
                        key={s}
                        onClick={() => setTicketStatus(s)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                          ticketStatus === s ? "bg-olive-leaf text-white" : "bg-cornsilk text-olive-leaf hover:bg-vanilla-cream"
                        }`}
                      >
                        {s === "" ? "all" : s.replace("_", " ")}
                      </button>
                    ))}
                    <select className={`${inputClass} sm:w-48`} value={ticketCategory} onChange={(e) => setTicketCategory(e.target.value)}>
                      <option value="">All categories</option>
                      {Object.entries(categoryLabels).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Search ingredient..."
                      className={`${inputClass} sm:w-48`}
                      value={ticketIngredient}
                      onChange={(e) => setTicketIngredient(e.target.value)}
                    />
                    <input
                      type="date"
                      className={`${inputClass} sm:w-40`}
                      value={ticketStartDate}
                      onChange={(e) => setTicketStartDate(e.target.value)}
                    />
                    <span className="self-center text-xs text-olive-leaf/60">to</span>
                    <input
                      type="date"
                      className={`${inputClass} sm:w-40`}
                      value={ticketEndDate}
                      onChange={(e) => setTicketEndDate(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setTicketStatus(""); setTicketCategory(""); setTicketIngredient("");
                        setTicketStartDate(""); setTicketEndDate("");
                      }}
                      className="inline-flex h-[42px] items-center justify-center gap-1 rounded-xl border border-olive-leaf bg-white px-4 text-sm font-semibold text-black-forest transition-all duration-300 hover:scale-105 hover:bg-olive-leaf hover:text-white hover:shadow-lg active:scale-95"
                    >
                      <X size={14} /> Clear
                    </button>
                  </div>

                  {tickets.length === 0 ? (
                    <p className="text-sm text-olive-leaf/60">No tickets here.</p>
                  ) : (
                    <ul className="space-y-3">
                      {tickets.map((tk) => (
                        <li key={tk._id} className="rounded-2xl bg-cornsilk/60 p-4 ring-1 ring-vanilla-cream">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-black-forest">{tk.subject}</p>
                              <p className="text-xs text-olive-leaf/60">
                                {tk.raisedBy?.name || `Guest: ${tk.guestName}`} ({tk.raisedBy?.email || tk.guestEmail}) • {categoryLabels[tk.category] || tk.category} •{" "}
                                {new Date(tk.createdAt).toLocaleDateString()}
                                {tk.relatedIngredient && (
                                  <> • Ingredient: <span className="font-medium text-olive-leaf">{tk.relatedIngredient}</span></>
                                )}
                                {tk.relatedProduct && (
                                  <> • <Link to={`/products/${tk.relatedProduct._id}`} className="font-semibold text-copperwood hover:underline">{tk.relatedProduct.name}</Link></>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusPill status={tk.status} />
                              <Button variant="secondary" className="inline-flex items-center gap-1 px-3 py-1.5 text-xs" onClick={() => setViewingTicket(tk)}>
                                <Eye size={14} /> View Details
                              </Button>
                              <Button className="bg-olive-leaf px-3 py-1.5 text-xs text-white hover:bg-black-forest" onClick={() => openHandle(tk)}>
                                Handle
                              </Button>
                            </div>
                          </div>
                          <p className="mt-2 text-sm text-olive-leaf/80">{tk.description}</p>
                          {tk.assignedTo && (
                            <p className="mt-1 text-xs text-olive-leaf/60">Assigned to {tk.assignedTo.name}</p>
                          )}
                          {tk.resolutionNote && (
                            <p className="mt-2 rounded-xl bg-white p-2.5 text-sm ring-1 ring-vanilla-cream">
                              Resolution: {tk.resolutionNote}
                              {tk.actionTaken && <> (Action: {tk.actionTaken})</>}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              {/* ── SUPERVISOR REQUESTS ── */}
              {tab === "requests" && (
                <Panel title="Supervisor applications">
                  <div className="mb-4 flex gap-2">
                    {["pending", "approved", "rejected", ""].map((s) => (
                      <button
                        key={s}
                        onClick={() => setSupReqFilter(s)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                          supReqFilter === s ? "bg-olive-leaf text-white" : "bg-cornsilk text-olive-leaf hover:bg-vanilla-cream"
                        }`}
                      >
                        {s === "" ? "all" : s}
                      </button>
                    ))}
                  </div>
                  {supReqs.length === 0 ? (
                    <p className="text-sm text-olive-leaf/60">No applications here.</p>
                  ) : (
                    <ul className="space-y-3">
                      {supReqs.map((r) => (
                        <li key={r._id} className="rounded-2xl bg-cornsilk/60 p-4 ring-1 ring-vanilla-cream">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-black-forest">{r.name} <span className="font-normal text-olive-leaf/60">({r.email})</span></p>
                              <p className="text-xs text-olive-leaf/60">
                                {r.organization && <>{r.organization} • </>}
                                applied {new Date(r.createdAt).toLocaleDateString()}
                                {r.reviewedBy && <> • decided by {r.reviewedBy.name}</>}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusPill status={r.status} />
                              {r.status === "pending" && (
                                <Button className="bg-olive-leaf px-3 py-1.5 text-xs text-white hover:bg-black-forest" onClick={() => { setDeciding(r); setDecNote(""); }}>
                                  Review
                                </Button>
                              )}
                            </div>
                          </div>
                          {r.experience && (
                            <p className="mt-2 text-sm text-olive-leaf/80"><span className="font-semibold text-black-forest">Experience:</span> {r.experience}</p>
                          )}
                          <p className="mt-1 text-sm italic text-olive-leaf/70">“{r.message}”</p>
                          {r.reviewNote && (
                            <p className="mt-2 rounded-xl bg-white p-2.5 text-sm ring-1 ring-vanilla-cream">
                              Decision note: {r.reviewNote}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}
            </motion.div>
          )}

          {/* Ticket Detail modal */}
          {viewingTicket && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
              onClick={() => setViewingTicket(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-2xl rounded-3xl bg-white p-6 shadow-xl"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-black-forest">
                    <Eye size={18} className="text-olive-leaf" /> Ticket Details
                  </h3>
                  <button onClick={() => setViewingTicket(null)} className="rounded-full p-1.5 text-olive-leaf hover:bg-cornsilk">
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Title / Subject */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Title</label>
                    <p className="text-lg font-bold text-black-forest">{viewingTicket.subject}</p>
                  </div>

                  {/* Category & Status */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Category</label>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sunlit-clay/10 px-3 py-1 text-xs font-medium text-sunlit-clay">
                        <Tag size={12} />
                        {categoryLabels[viewingTicket.category] || viewingTicket.category}
                      </span>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Status</label>
                      <StatusPill status={viewingTicket.status} />
                    </div>
                  </div>

                  {/* Raised by */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-start gap-2.5">
                      <User size={16} className="mt-0.5 text-olive-leaf" />
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Raised by</label>
                        <p className="font-medium text-black-forest">{viewingTicket.raisedBy?.name || viewingTicket.guestName || "Unknown"}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Mail size={16} className="mt-0.5 text-olive-leaf" />
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Email</label>
                        <p className="font-medium text-black-forest">{viewingTicket.raisedBy?.email || viewingTicket.guestEmail || "—"}</p>
                      </div>
                    </div>
                  </div>

                  {/* Detailed message */}
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Detailed Message</label>
                    <div className="max-h-36 overflow-y-auto rounded-xl bg-cornsilk/30 p-3 text-sm text-olive-leaf/80">
                      {viewingTicket.description}
                    </div>
                  </div>

                  {/* Related product / ingredient */}
                  {(viewingTicket.relatedProduct || viewingTicket.relatedIngredient) && (
                    <div className="grid grid-cols-2 gap-4">
                      {viewingTicket.relatedIngredient && (
                        <div>
                          <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Ingredient</label>
                          <p className="font-medium text-olive-leaf">{viewingTicket.relatedIngredient}</p>
                        </div>
                      )}
                      {viewingTicket.relatedProduct && (
                        <div>
                          <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Related Product</label>
                          <p className="font-medium text-black-forest">{viewingTicket.relatedProduct.name}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Timestamps */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-start gap-2.5">
                      <Clock size={16} className="mt-0.5 text-olive-leaf" />
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Created</label>
                        <p className="text-olive-leaf/70">{new Date(viewingTicket.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2.5">
                      <Clock size={16} className="mt-0.5 text-olive-leaf" />
                      <div>
                        <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Last Updated</label>
                        <p className="text-olive-leaf/70">{new Date(viewingTicket.updatedAt).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>

                  {/* Assigned to / Action / Resolution */}
                  {viewingTicket.assignedTo && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Assigned to</label>
                      <p className="font-medium text-black-forest">{viewingTicket.assignedTo.name} ({viewingTicket.assignedTo.email})</p>
                    </div>
                  )}

                  {viewingTicket.actionTaken && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Action taken</label>
                      <p className="rounded-xl bg-black-forest/5 p-3 text-sm text-olive-leaf/80">{viewingTicket.actionTaken}</p>
                    </div>
                  )}

                  {viewingTicket.resolutionNote && (
                    <div>
                      <label className="mb-1 block text-xs font-semibold uppercase text-olive-leaf/60">Resolution note (visible to user)</label>
                      <p className="rounded-xl bg-green-50/50 p-3 text-sm text-olive-leaf/80">{viewingTicket.resolutionNote}</p>
                    </div>
                  )}

                  {viewingTicket.resolvedBy && viewingTicket.resolvedAt && (
                    <div className="text-sm">
                      <label className="font-medium text-olive-leaf">Resolved by:</label>{" "}
                      <span className="text-olive-leaf/70">{viewingTicket.resolvedBy.name} — {new Date(viewingTicket.resolvedAt).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                <div className="mt-6 flex gap-3">
                  <Button className="flex-1 bg-olive-leaf font-bold text-white hover:bg-black-forest" onClick={() => { setViewingTicket(null); openHandle(viewingTicket); }}>
                    Take action
                  </Button>
                  <Button variant="secondary" className="flex-1" onClick={() => setViewingTicket(null)}>
                    Close
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* Handle-ticket modal */}
          {handling && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-black-forest">
                    <TrendingUp size={18} className="text-olive-leaf" /> Take action
                  </h3>
                  <button onClick={() => setHandling(null)} className="rounded-full p-1.5 text-olive-leaf hover:bg-cornsilk">
                    <X size={18} />
                  </button>
                </div>
                <p className="mb-4 text-sm text-olive-leaf/70">{handling.subject}</p>
                <form onSubmit={submitHandle} className="space-y-3">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Status</span>
                    <select className={inputClass} value={hForm.status} onChange={(e) => setHForm({ ...hForm, status: e.target.value })}>
                      <option value="open">open</option>
                      <option value="in_review">in review</option>
                      <option value="resolved">resolved</option>
                      <option value="dismissed">dismissed</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Assign to (supervisor/admin)</span>
                    <select className={inputClass} value={hForm.assignedTo} onChange={(e) => setHForm({ ...hForm, assignedTo: e.target.value })}>
                      <option value="">Unassigned</option>
                      {staff.map((s) => (
                        <option key={s._id} value={s._id}>{s.name} ({s.role})</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Action taken (e.g. warned supervisor, fixed product…)</span>
                    <input
                      className={inputClass}
                      placeholder="What did you do about it?"
                      value={hForm.actionTaken}
                      onChange={(e) => setHForm({ ...hForm, actionTaken: e.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Resolution note (visible to the user)</span>
                    <textarea
                      rows={3}
                      className={`${inputClass} resize-none`}
                      value={hForm.resolutionNote}
                      onChange={(e) => setHForm({ ...hForm, resolutionNote: e.target.value })}
                    />
                  </label>
                  <Button type="submit" className="w-full bg-olive-leaf font-bold text-white hover:bg-black-forest">
                    Save
                  </Button>
                </form>
              </div>
            </div>
          )}

          {/* Decide supervisor-application modal */}
          {deciding && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-black-forest">
                    <UserPlus size={18} className="text-olive-leaf" /> {deciding.name}
                  </h3>
                  <button onClick={() => setDeciding(null)} className="rounded-full p-1.5 text-olive-leaf hover:bg-cornsilk">
                    <X size={18} />
                  </button>
                </div>
                <p className="mb-4 text-sm text-olive-leaf/70">
                  {deciding.email} — approving creates a supervisor account they can log in with immediately.
                </p>
                <textarea
                  rows={3}
                  className={`${inputClass} resize-none`}
                  placeholder="Note for the applicant (optional)…"
                  value={decNote}
                  onChange={(e) => setDecNote(e.target.value)}
                />
                <div className="mt-4 flex gap-3">
                  <Button onClick={() => decideSupReq("approve")} className="flex-1 bg-olive-leaf font-bold text-white hover:bg-black-forest">
                    Accept
                  </Button>
                  <Button onClick={() => decideSupReq("reject")} className="flex-1 bg-bad font-bold text-white hover:opacity-90">
                    Deny
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Edit ingredient inline form */}
          {ingEditing && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
              onClick={() => { setIngEditing(null); setIngEditForm({}); }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-black-forest">
                    <FlaskConical size={18} className="text-olive-leaf" /> Edit: {ingEditing}
                  </h3>
                  <button onClick={() => { setIngEditing(null); setIngEditForm({}); }} className="rounded-full p-1.5 text-olive-leaf hover:bg-cornsilk">
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); handleEditIngredient(ingEditing); }} className="space-y-3">
                  <select className={inputClass} value={ingEditForm.category} onChange={(e) => setIngEditForm({ ...ingEditForm, category: e.target.value })}>
                    <option value="good">Good</option>
                    <option value="neutral">Neutral</option>
                    <option value="harmful">Harmful</option>
                    <option value="warning">Warning</option>
                  </select>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {ingEditForm.category === "good" ? (
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-black-forest">Bonus (1-20)</span>
                        <input type="number" min="1" max="20" step="1" value={ingEditForm.bonus} onChange={(e) => setIngEditForm({ ...ingEditForm, bonus: parseInt(e.target.value) || 5 })} className={inputClass} />
                      </label>
                    ) : (
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-medium text-black-forest">Penalty (1-20)</span>
                        <input type="number" min="1" max="20" step="1" value={ingEditForm.penalty} onChange={(e) => setIngEditForm({ ...ingEditForm, penalty: parseInt(e.target.value) || 5 })} className={inputClass} />
                      </label>
                    )}
                  </div>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-black-forest">Reason</span>
                    <textarea rows={3} value={ingEditForm.reason} onChange={(e) => setIngEditForm({ ...ingEditForm, reason: e.target.value })} className={`${inputClass} resize-none`} />
                  </label>
                  <div className="flex gap-3">
                    <Button type="submit" className="flex-1 bg-olive-leaf font-bold text-white hover:bg-black-forest">Save</Button>
                    <Button type="button" variant="secondary" className="flex-1" onClick={() => { setIngEditing(null); setIngEditForm({}); }}>Cancel</Button>
                    <Button
                      type="button"
                      className="flex-1 bg-bad font-bold text-white hover:opacity-90"
                      onClick={() => {
                        handleDeleteIngredient(ingEditing);
                        setIngEditing(null);
                        setIngEditForm({});
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </Container>
      </main>
    </>
  );
};

const Stat = ({ label, value, sub }) => (
  <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-vanilla-cream">
    <p className="text-3xl font-bold text-black-forest">{value}</p>
    <p className="text-sm text-olive-leaf/70">{label}</p>
    {sub && <p className="mt-0.5 text-xs text-olive-leaf/50">{sub}</p>}
  </div>
);

const Panel = ({ title, children, className = "" }) => (
  <div className={`rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream ${className}`}>
    <h3 className="mb-4 text-lg font-bold text-black-forest">{title}</h3>
    {children}
  </div>
);

const LeaderList = ({ rows }) => (
  rows.length === 0
    ? <p className="text-sm text-olive-leaf/60">No data yet.</p>
    : <ul className="space-y-2">
        {rows.map((r, i) => (
          <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-cornsilk/60 px-4 py-2.5 text-sm ring-1 ring-vanilla-cream">
            <span className="truncate"><span className="font-semibold text-black-forest">{r.name}</span> <span className="text-olive-leaf/50">({r.sub})</span></span>
            <span className="shrink-0 font-bold text-olive-leaf">{r.right}</span>
          </li>
        ))}
      </ul>
);

const Th = ({ children }) => <th className="px-3 py-2 font-semibold">{children}</th>;
const Td = ({ children, bold }) => (
  <td className={`px-3 py-2.5 ${bold ? "font-bold text-black-forest" : "text-olive-leaf/80"}`}>{children}</td>
);

const StatusPill = ({ status }) => {
  const style = {
    open: "bg-warn/10 text-warn ring-warn/25",
    in_review: "bg-sunlit-clay/15 text-black-forest ring-sunlit-clay/40",
    resolved: "bg-olive-leaf/10 text-olive-leaf ring-olive-leaf/25",
    dismissed: "bg-pearl-beige/40 text-olive-leaf/60 ring-vanilla-cream",
  }[status];
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ring-1 ${style}`}>
      {status.replace("_", " ")}
    </span>
  );
};

export default AdminDashboard;