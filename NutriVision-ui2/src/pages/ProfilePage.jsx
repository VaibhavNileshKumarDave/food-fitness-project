import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Loader2, User as UserIcon, Package, FileEdit, TicketPlus,
  Trash2, Pencil, Plus, X,
} from "lucide-react";
import Container from "../components/ui/Container";
import Button from "../components/ui/Button";
import useAuthStore from "../store/authStore";
import {
  getMyProducts, getMyRequests, getMyComplaints, raiseComplaint,
  deleteProduct, updateMyProfile,
} from "../services/api";

const inputClass =
  "w-full rounded-xl border border-vanilla-cream bg-cornsilk/30 px-4 py-2.5 text-black-forest placeholder:text-olive-leaf/40 outline-none transition focus:border-sunlit-clay focus:ring-2 focus:ring-sunlit-clay/30";

const TABS = [
  { key: "products", label: "My Products", icon: Package },
  { key: "requests", label: "My Update Requests", icon: FileEdit },
  { key: "tickets", label: "My Tickets", icon: TicketPlus },
];

const STATUS_STYLE = {
  pending: "bg-warn/10 text-warn ring-warn/25",
  approved: "bg-olive-leaf/10 text-olive-leaf ring-olive-leaf/25",
  rejected: "bg-bad/10 text-bad ring-bad/25",
  open: "bg-warn/10 text-warn ring-warn/25",
  in_review: "bg-sunlit-clay/15 text-black-forest ring-sunlit-clay/40",
  resolved: "bg-olive-leaf/10 text-olive-leaf ring-olive-leaf/25",
  dismissed: "bg-pearl-beige/40 text-olive-leaf/60 ring-vanilla-cream",
};

const ProfilePage = () => {
  const user = useAuthStore((s) => s.user);
  const setAuth = useAuthStore((s) => s.setAuth);
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({ name: "", currentPassword: "", password: "" });
  const [profileMsg, setProfileMsg] = useState("");
  const [ticketOpen, setTicketOpen] = useState(false);
  const [ticket, setTicket] = useState({ subject: "", description: "", category: "other" });
  const [ticketMsg, setTicketMsg] = useState("");

  const load = async () => {
    try {
      const [p, r, t] = await Promise.all([getMyProducts(), getMyRequests(), getMyComplaints()]);
      setProducts(p.data || []);
      setRequests(r.data || []);
      setTickets(t.data || []);
    } catch {
      // one of them failed — keep what we have
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      await load();
      if (mounted && user) setProfile((f) => ({ ...f, name: user.name }));
    })();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product permanently?")) return;
    await deleteProduct(id);
    setProducts((ps) => ps.filter((p) => p._id !== id));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg("");
    try {
      const payload = { name: profile.name };
      if (profile.password) {
        payload.password = profile.password;
        payload.currentPassword = profile.currentPassword;
      }
      const res = await updateMyProfile(payload);
      setAuth(res.user, useAuthStore.getState().token);
      setProfileMsg("Profile updated.");
      setEditing(false);
      setProfile((f) => ({ ...f, currentPassword: "", password: "" }));
    } catch (err) {
      setProfileMsg(err.response?.data?.error || "Failed to update.");
    }
  };

  const handleTicket = async (e) => {
    e.preventDefault();
    setTicketMsg("");
    try {
      await raiseComplaint(ticket);
      setTicket({ subject: "", description: "", category: "other" });
      setTicketOpen(false);
      const t = await getMyComplaints();
      setTickets(t.data || []);
    } catch (err) {
      setTicketMsg(err.response?.data?.error || "Failed to raise ticket.");
    }
  };

  return (
    <>
      <main className="min-h-[calc(100vh-4rem)] bg-porcelain pb-20">
        <Container className="max-w-5xl">
          {/* Header */}
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream sm:p-8">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-olive-leaf text-2xl font-bold text-white">
                {(user?.name?.[0] || user?.email?.[0] || "?").toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-2xl font-bold text-black-forest">{user?.name}</h2>
                <p className="text-sm text-olive-leaf/70">{user?.email}</p>
              </div>
              <span className="rounded-full bg-pearl-beige px-3 py-1 text-xs font-bold capitalize text-olive-leaf">
                {user?.role}
              </span>
              <Button
                variant="secondary"
                className="text-xs"
                onClick={() => setEditing((v) => !v)}
              >
                Edit profile
              </Button>
            </div>

            {editing && (
              <form onSubmit={handleProfileSave} className="mt-6 grid gap-3 border-t border-vanilla-cream pt-6 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-black-forest">Name</span>
                  <input
                    className={inputClass}
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  />
                </label>
                <div />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-black-forest">Current password (to change password)</span>
                  <input
                    type="password"
                    className={inputClass}
                    value={profile.currentPassword}
                    onChange={(e) => setProfile({ ...profile, currentPassword: e.target.value })}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-black-forest">New password</span>
                  <input
                    type="password"
                    className={inputClass}
                    value={profile.password}
                    onChange={(e) => setProfile({ ...profile, password: e.target.value })}
                  />
                </label>
                <div className="flex items-center gap-3 sm:col-span-2">
                  <Button type="submit" className="bg-olive-leaf text-white hover:bg-black-forest">
                    Save
                  </Button>
                  {profileMsg && <span className="text-sm text-olive-leaf">{profileMsg}</span>}
                </div>
              </form>
            )}
          </div>

          {/* Tabs */}
          <div className="mt-6 flex w-fit gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-vanilla-cream">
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

          {loading ? (
            <div className="mt-8 flex justify-center text-olive-leaf">
              <Loader2 size={28} className="animate-spin" />
            </div>
          ) : (
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
              {tab === "products" && (
                <Card title="Products you added" empty={products.length === 0} emptyText="You haven't added any products yet.">
                  <div className="grid gap-4 sm:grid-cols-2">
                    {products.map((p) => (
                      <div key={p._id} className="flex items-center gap-3 rounded-2xl bg-cornsilk/60 p-3 ring-1 ring-vanilla-cream">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-porcelain">
                          {p.imageUrl ? <img src={p.imageUrl} alt="" className="h-full w-full object-contain" /> : <span className="text-xl">🥦</span>}
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link to={`/products/${p._id}`} className="block truncate font-bold text-black-forest hover:text-olive-leaf">
                            {p.name}
                          </Link>
                          <span className="text-xs text-olive-leaf/60">Score {p.scores?.overall ?? "—"}</span>
                        </div>
                        <Link to={`/products/${p._id}/edit`} className="rounded-lg p-2 text-olive-leaf transition hover:bg-white" title="Edit">
                          <Pencil size={16} />
                        </Link>
                        <button onClick={() => handleDelete(p._id)} className="rounded-lg p-2 text-bad transition hover:bg-white" title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {tab === "requests" && (
                <Card title="Your proposed updates" empty={requests.length === 0} emptyText="No update proposals yet. Open any product you didn't add and click Propose update.">
                  <ul className="space-y-3">
                    {requests.map((r) => (
                      <li key={r._id} className="rounded-2xl bg-cornsilk/60 p-4 ring-1 ring-vanilla-cream">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link to={`/products/${r.product?._id || r.product}`} className="font-bold text-black-forest hover:text-olive-leaf">
                            {r.product?.name || "Product"}
                          </Link>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${STATUS_STYLE[r.status]}`}>
                            {r.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-olive-leaf/60">
                          Changed: {Object.keys(r.changes || {}).join(", ")} •{" "}
                          {new Date(r.createdAt).toLocaleDateString()}
                        </p>
                        {r.reviewNote && (
                          <p className="mt-2 rounded-xl bg-white p-2.5 text-sm text-olive-leaf ring-1 ring-vanilla-cream">
                            Reviewer note: {r.reviewNote}
                          </p>
                        )}
                        {r.status === "rejected" && (
                          <button
                            onClick={() => {
                              setTicket({
                                subject: `My update for "${r.product?.name || "product"}" was rejected`,
                                description: "",
                                category: "update_rejected",
                              });
                              setTicketOpen(true);
                            }}
                            className="mt-2 text-xs font-bold text-copperwood hover:underline"
                          >
                            Raise a ticket about this →
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {tab === "tickets" && (
                <Card
                  title="Your tickets"
                  empty={tickets.length === 0}
                  emptyText="No tickets. If an update is rejected or product data looks wrong, raise one."
                  action={
                    <Button className="inline-flex items-center gap-1 bg-olive-leaf text-xs text-white hover:bg-black-forest" onClick={() => setTicketOpen(true)}>
                      <Plus size={14} /> New ticket
                    </Button>
                  }
                >
                  <ul className="space-y-3">
                    {tickets.map((t) => (
                      <li key={t._id} className="rounded-2xl bg-cornsilk/60 p-4 ring-1 ring-vanilla-cream">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-black-forest">{t.subject}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${STATUS_STYLE[t.status]}`}>
                            {t.status.replace("_", " ")}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-olive-leaf/80">{t.description}</p>
                        {t.resolutionNote && (
                          <p className="mt-2 rounded-xl bg-white p-2.5 text-sm text-olive-leaf ring-1 ring-vanilla-cream">
                            Admin: {t.resolutionNote}
                            {t.actionTaken && <> (Action: {t.actionTaken})</>}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </motion.div>
          )}

          {/* New ticket modal */}
          {ticketOpen && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
              <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-black-forest">Raise a ticket</h3>
                  <button onClick={() => setTicketOpen(false)} className="rounded-full p-1.5 text-olive-leaf hover:bg-cornsilk">
                    <X size={18} />
                  </button>
                </div>
                <form onSubmit={handleTicket} className="space-y-3">
                  <select
                    className={inputClass}
                    value={ticket.category}
                    onChange={(e) => setTicket({ ...ticket, category: e.target.value })}
                  >
                    <option value="update_rejected">My update was rejected</option>
                    <option value="wrong_data">Wrong product data</option>
                    <option value="delete_request">Request product deletion</option>
                    <option value="supervisor_issue">Issue with a supervisor</option>
                    <option value="other">Other</option>
                  </select>
                  <input
                    required
                    className={inputClass}
                    placeholder="Subject"
                    value={ticket.subject}
                    onChange={(e) => setTicket({ ...ticket, subject: e.target.value })}
                  />
                  <textarea
                    required
                    rows={4}
                    className={`${inputClass} resize-none`}
                    placeholder="Describe the problem…"
                    value={ticket.description}
                    onChange={(e) => setTicket({ ...ticket, description: e.target.value })}
                  />
                  {ticketMsg && <p className="text-sm font-medium text-bad">{ticketMsg}</p>}
                  <Button type="submit" className="w-full bg-olive-leaf font-bold text-white hover:bg-black-forest">
                    Submit ticket
                  </Button>
                </form>
              </div>
            </div>
          )}
        </Container>
      </main>
    </>
  );
};

const Card = ({ title, empty, emptyText, action, children }) => (
  <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-vanilla-cream">
    <div className="mb-5 flex items-center justify-between">
      <h3 className="flex items-center gap-2 text-lg font-bold text-black-forest">
        <UserIcon size={18} className="text-olive-leaf" /> {title}
      </h3>
      {action}
    </div>
    {empty ? <p className="rounded-2xl bg-porcelain p-6 text-center text-sm text-olive-leaf/60">{emptyText}</p> : children}
  </div>
);

export default ProfilePage;
