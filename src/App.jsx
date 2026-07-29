import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users, Gamepad2, Trophy, HeartHandshake, Plus, Pin, MapPin, Calendar,
  X, Star, ChevronRight, Sparkles, ClipboardList, TrendingUp, UserPlus,
  LayoutGrid, PlusCircle, Trash2, CheckCircle2, Circle, CheckCircle,
  ShieldAlert, Lock, Smile, ThumbsUp, AlertTriangle, MessageSquare,
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

const CATEGORIES = {
  "Team Building": { color: "#6FA287", icon: Users, tag: "TB" },
  "Games": { color: "#F2A93B", icon: Gamepad2, tag: "GM" },
  "Sports": { color: "#E8604C", icon: Trophy, tag: "SP" },
  "Wellness & Social": { color: "#5B7FA6", icon: HeartHandshake, tag: "WS" },
};
const DEPARTMENTS = ["All Departments", "Sales Floor", "Stockroom", "Cashier / Front End", "Management"];
const CONCERN_CATEGORIES = ["Safety", "Conduct / Respect at Work", "Workload / Burnout", "Facilities", "Other"];
const CONCERN_STATUSES = ["Open", "In Review", "Resolved"];

const KEYS = {
  activities: "primark-engagement-board-activities",
  tasks: "primark-hub-tasks",
  pulse: "primark-hub-pulse",
  csat: "primark-hub-csat",
  concerns: "primark-hub-concerns",
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayStr = () => new Date().toISOString().slice(0, 10);
const rot = (i) => (i % 3 === 0 ? "-1.4deg" : i % 3 === 1 ? "1.1deg" : "-0.5deg");
const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

const inputStyle = {
  width: "100%", border: "1.5px solid #E6E1D6", borderRadius: 8, padding: "9px 12px",
  fontSize: 14, fontFamily: "'Work Sans', sans-serif", color: "#22283B", background: "#FCFBF8",
};

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-[var(--muted)] mb-1.5 block uppercase tracking-wide">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-[var(--muted)] block mt-1">{hint}</span>}
    </label>
  );
}

function StarRating({ value, onChange, size = 16, readOnly = false }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          onClick={() => onChange && onChange(n)}
          style={{ cursor: readOnly ? "default" : "pointer" }}
        >
          <Star size={size} fill={value >= n ? "var(--marigold)" : "none"} color={value >= n ? "var(--marigold)" : "#cfc9bd"} />
        </button>
      ))}
    </div>
  );
}

function last14Days() {
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

function trendData(entries, dateField, valueField) {
  const days = last14Days();
  return days.map((d) => {
    const dayEntries = entries.filter((e) => e[dateField] === d);
    const avg = dayEntries.length ? dayEntries.reduce((s, e) => s + Number(e[valueField]), 0) / dayEntries.length : null;
    return { date: d.slice(5), avg: avg != null ? Number(avg.toFixed(2)) : null };
  });
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-black/5 flex items-center gap-3">
      <div style={{ background: color + "22" }} className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
        <Icon size={18} color={color} />
      </div>
      <div>
        <div className="mono display text-2xl leading-none" style={{ color: "var(--ink)" }}>{value}</div>
        <div className="text-[11px] text-[var(--muted)] mt-1 font-medium">{label}</div>
      </div>
    </div>
  );
}

function MiniTrend({ data, color, label }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-black/5">
      <div className="text-xs font-semibold text-[var(--muted)] mb-2 uppercase tracking-wide">{label}</div>
      <ResponsiveContainer width="100%" height={90}>
        <LineChart data={data}>
          <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#8891A3" }} interval={2} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 5]} hide />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, border: "1px solid #eee" }} />
          <Line type="monotone" dataKey="avg" stroke={color} strokeWidth={2.5} dot={{ r: 2 }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function EngagementHub() {
  const [tab, setTab] = useState("dashboard");
  const [loaded, setLoaded] = useState(false);
  const [activities, setActivities] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [pulse, setPulse] = useState([]);
  const [csat, setCsat] = useState([]);
  const [concerns, setConcerns] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    (async () => {
      const load = async (key) => {
        try {
          const r = await window.storage.get(key, true);
          return r && r.value ? JSON.parse(r.value) : [];
        } catch (e) { return []; }
      };
      const [a, t, p, c, co] = await Promise.all([
        load(KEYS.activities), load(KEYS.tasks), load(KEYS.pulse), load(KEYS.csat), load(KEYS.concerns),
      ]);
      setActivities(a); setTasks(t); setPulse(p); setCsat(c); setConcerns(co);
      setLoaded(true);
    })();
  }, []);

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(""), 2600); }

  const persist = useCallback(async (key, setter, list) => {
    setter(list);
    try { await window.storage.set(key, JSON.stringify(list), true); }
    catch (e) { showToast("Couldn't save — try again"); }
  }, []);

  // ---- Activities ----
  const addActivity = (a) => { persist(KEYS.activities, setActivities, [...activities, { ...a, id: uid(), participants: [], createdAt: Date.now() }]); showToast("Pinned to the board"); setTab("activities"); };
  const deleteActivity = (id) => { persist(KEYS.activities, setActivities, activities.filter((a) => a.id !== id)); setSelectedActivity(null); showToast("Removed"); };
  const addParticipant = (activityId, name, department) => {
    const list = activities.map((a) => a.id === activityId ? { ...a, participants: [...a.participants, { id: uid(), name, department, score: null }] } : a);
    persist(KEYS.activities, setActivities, list); setSelectedActivity(list.find((a) => a.id === activityId));
  };
  const removeParticipant = (activityId, pid) => {
    const list = activities.map((a) => a.id === activityId ? { ...a, participants: a.participants.filter((p) => p.id !== pid) } : a);
    persist(KEYS.activities, setActivities, list); setSelectedActivity(list.find((a) => a.id === activityId));
  };
  const rateParticipant = (activityId, pid, score) => {
    const list = activities.map((a) => a.id === activityId ? { ...a, participants: a.participants.map((p) => p.id === pid ? { ...p, score } : p) } : a);
    persist(KEYS.activities, setActivities, list); setSelectedActivity(list.find((a) => a.id === activityId));
  };

  // ---- Tasks ----
  const addTask = (t) => { persist(KEYS.tasks, setTasks, [...tasks, { ...t, id: uid(), done: false, createdAt: Date.now() }]); showToast("Task added"); };
  const toggleTask = (id) => persist(KEYS.tasks, setTasks, tasks.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  const deleteTask = (id) => persist(KEYS.tasks, setTasks, tasks.filter((t) => t.id !== id));

  // ---- Pulse ----
  const addPulse = (p) => { persist(KEYS.pulse, setPulse, [...pulse, { ...p, id: uid(), date: todayStr() }]); showToast("Check-in received"); };

  // ---- CSAT ----
  const addCsat = (c) => { persist(KEYS.csat, setCsat, [...csat, { ...c, id: uid(), date: todayStr() }]); showToast("Score logged"); };

  // ---- Concerns ----
  const addConcern = (c) => { persist(KEYS.concerns, setConcerns, [...concerns, { ...c, id: uid(), date: todayStr(), status: "Open", managerNote: "" }]); showToast("Submitted confidentially"); };
  const updateConcern = (id, patch) => persist(KEYS.concerns, setConcerns, concerns.map((c) => c.id === id ? { ...c, ...patch } : c));

  const upcoming = useMemo(() => activities.filter((a) => a.date >= todayStr()).sort((a, b) => a.date.localeCompare(b.date)), [activities]);
  const past = useMemo(() => activities.filter((a) => a.date < todayStr()).sort((a, b) => b.date.localeCompare(a.date)), [activities]);
  const openTasks = tasks.filter((t) => !t.done);
  const overdueTasks = openTasks.filter((t) => t.dueDate && t.dueDate < todayStr());
  const pulseTrend = useMemo(() => trendData(pulse, "date", "mood"), [pulse]);
  const csatTrend = useMemo(() => trendData(csat, "date", "score"), [csat]);
  const avgPulse = pulse.length ? (pulse.reduce((s, p) => s + Number(p.mood), 0) / pulse.length).toFixed(1) : "—";
  const avgCsat = csat.length ? (csat.reduce((s, c) => s + Number(c.score), 0) / csat.length).toFixed(1) : "—";
  const openConcerns = concerns.filter((c) => c.status !== "Resolved");

  const TABS = [
    { id: "dashboard", short: "Home", label: "Dashboard", icon: LayoutGrid },
    { id: "activities", short: "Board", label: "Engagement Board", icon: Pin },
    { id: "tasks", short: "Tasks", label: "Tasks", icon: ClipboardList },
    { id: "pulse", short: "Pulse", label: "Pulse Check", icon: Smile },
    { id: "csat", short: "Customers", label: "Customer Satisfaction", icon: ThumbsUp },
    { id: "concerns", short: "Safe Space", label: "Safe Space", icon: ShieldAlert },
  ];
  const currentTab = TABS.find((t) => t.id === tab);
  const headerTitle = tab === "add-activity" ? "Post Activity" : (currentTab ? currentTab.label : "");

  return (
    <div style={{ fontFamily: "'Work Sans', sans-serif", background: "var(--chalk)", minHeight: "100%" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Anton&family=Work+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap');
        :root {
          --ink: #22283B; --marigold: #F2A93B; --chalk: #F7F5F0; --sage: #6FA287;
          --coral: #E8604C; --slate: #5B7FA6; --muted: #8891A3;
          --brand: #00A3DA; --brand-dark: #0B1F2E;
        }
        .display { font-family: 'Anton', sans-serif; letter-spacing: 0.02em; }
        .mono { font-family: 'Space Mono', monospace; }
        .wordmark { letter-spacing: 0.12em; font-weight: 600; }
        .cork { background-color: var(--chalk); background-image: radial-gradient(rgba(34,40,59,0.06) 1px, transparent 1px); background-size: 14px 14px; }
        .pin-card { position: relative; transition: transform 0.15s ease, box-shadow 0.15s ease; }
        .pin-card:hover { transform: rotate(0deg) translateY(-3px) !important; box-shadow: 0 10px 24px rgba(34,40,59,0.18); }
        .pin-dot { position:absolute; top:-9px; left:50%; transform:translateX(-50%); width:16px; height:16px; border-radius:50%; box-shadow: 0 2px 3px rgba(0,0,0,0.35); z-index:2; }
        .tab-btn { transition: all 0.15s ease; }
        .scrollbar-thin::-webkit-scrollbar { width: 6px; height: 6px; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: #cfc9bd; border-radius: 4px; }
        button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .pin-card, .tab-btn, .sheet-in { transition: none !important; animation: none !important; } }

        .app-shell { max-width: 480px; margin: 0 auto; min-height: 100%; background: var(--chalk); position: relative; box-shadow: 0 0 40px rgba(0,0,0,0.06); }
        @media (min-width: 640px) { .app-shell { max-width: 100%; box-shadow: none; } }
        .topbar { position: sticky; top: 0; z-index: 20; background: var(--brand); padding-top: env(safe-area-inset-top); }
        .bottomnav { position: sticky; bottom: 0; z-index: 20; background: white; border-top: 1px solid #ECE7DC; padding-bottom: env(safe-area-inset-bottom); }
        .nav-item { display: flex; flex-direction: column; align-items: center; gap: 3px; flex: 1; padding: 8px 2px 7px; position: relative; }
        .nav-dot { position: absolute; top: 3px; width: 4px; height: 4px; border-radius: 50%; background: var(--brand); }
        @keyframes sheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .sheet-in { animation: sheetUp 0.22s ease-out; }
      `}</style>

      <div className="app-shell flex flex-col" style={{ minHeight: "100vh" }}>
        <header className="topbar px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div style={{ background: "var(--brand-dark)" }} className="w-8 h-8 rounded-md flex items-center justify-center shadow-md shrink-0">
              <Sparkles size={16} color="var(--brand)" />
            </div>
            <div className="min-w-0">
              <p className="wordmark text-[9px] text-white/80 uppercase leading-none mb-0.5">Primark</p>
              <h1 className="display text-lg text-white leading-none truncate">{headerTitle.toUpperCase()}</h1>
            </div>
          </div>
        </header>

        <main className={(tab === "activities" ? "cork " : "") + "flex-1 px-4 py-5 pb-6"}>
          <div className="max-w-6xl mx-auto">
          {!loaded ? (
            <p className="mono text-sm text-[var(--muted)]">Loading the hub…</p>
          ) : tab === "dashboard" ? (
            <DashboardTab
              upcoming={upcoming} openTasks={openTasks} overdueTasks={overdueTasks}
              avgPulse={avgPulse} avgCsat={avgCsat} openConcerns={openConcerns}
              pulseTrend={pulseTrend} csatTrend={csatTrend}
              onOpenActivity={setSelectedActivity} onGoTab={setTab}
            />
          ) : tab === "activities" ? (
            <ActivitiesTab upcoming={upcoming} past={past} onOpen={setSelectedActivity} onGoAdd={() => setTab("add-activity")} setTab={setTab} />
          ) : tab === "add-activity" ? (
            <AddActivityForm onSubmit={addActivity} />
          ) : tab === "tasks" ? (
            <TasksTab tasks={tasks} onAdd={addTask} onToggle={toggleTask} onDelete={deleteTask} />
          ) : tab === "pulse" ? (
            <PulseTab entries={pulse} trend={pulseTrend} onAdd={addPulse} />
          ) : tab === "csat" ? (
            <CsatTab entries={csat} trend={csatTrend} onAdd={addCsat} />
          ) : (
            <ConcernsTab entries={concerns} onAdd={addConcern} onUpdate={updateConcern} />
          )}
          </div>
        </main>

        <nav className="bottomnav flex">
          {TABS.map((t) => {
            const active = tab === t.id || (t.id === "activities" && tab === "add-activity");
            return (
              <button key={t.id} onClick={() => setTab(t.id)} className="nav-item tab-btn">
                {active && <span className="nav-dot" />}
                <t.icon size={19} color={active ? "var(--brand)" : "var(--muted)"} />
                <span className="text-[9.5px] font-semibold" style={{ color: active ? "var(--brand)" : "var(--muted)" }}>{t.short}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {selectedActivity && (
        <ActivityModal activity={selectedActivity} onClose={() => setSelectedActivity(null)}
          onAddParticipant={addParticipant} onRemoveParticipant={removeParticipant}
          onRate={rateParticipant} onDelete={deleteActivity} />
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-lg shadow-lg text-sm font-medium flex items-center gap-2 z-50"
          style={{ background: "var(--ink)", color: "white" }}>
          <CheckCircle2 size={15} color="var(--marigold)" /> {toast}
        </div>
      )}
    </div>
  );
}

/* ---------------- DASHBOARD ---------------- */
function DashboardTab({ upcoming, openTasks, overdueTasks, avgPulse, avgCsat, openConcerns, pulseTrend, csatTrend, onOpenActivity, onGoTab }) {
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-8">
        <StatCard label="Upcoming Activities" value={upcoming.length} icon={Calendar} color="var(--sage)" />
        <StatCard label="Open Tasks" value={openTasks.length} icon={ClipboardList} color="var(--brand)" />
        <StatCard label="Overdue Tasks" value={overdueTasks.length} icon={AlertTriangle} color="var(--coral)" />
        <StatCard label="Avg Team Mood" value={avgPulse === "—" ? "—" : `${avgPulse}★`} icon={Smile} color="var(--marigold)" />
        <StatCard label="Avg Customer Sat." value={avgCsat === "—" ? "—" : `${avgCsat}★`} icon={ThumbsUp} color="var(--slate)" />
        <StatCard label="Open Concerns" value={openConcerns.length} icon={ShieldAlert} color="var(--coral)" />
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        <MiniTrend data={pulseTrend} color="var(--marigold)" label="Team mood · last 14 days" />
        <MiniTrend data={csatTrend} color="var(--slate)" label="Customer satisfaction · last 14 days" />
      </div>

      {overdueTasks.length > 0 && (
        <div className="mb-6 bg-[#E8604C0F] border border-[#E8604C33] rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} color="var(--coral)" />
            <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
              {overdueTasks.length} task{overdueTasks.length > 1 ? "s" : ""} overdue
            </span>
          </div>
          <button onClick={() => onGoTab("tasks")} className="text-xs font-semibold" style={{ color: "var(--coral)" }}>Review →</button>
        </div>
      )}
      {openConcerns.length > 0 && (
        <div className="mb-8 bg-[#0B1F2E08] border border-[#0B1F2E22] rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock size={16} color="var(--brand-dark)" />
            <span className="text-sm font-semibold" style={{ color: "var(--ink)" }}>
              {openConcerns.length} item{openConcerns.length > 1 ? "s" : ""} in the Safe Space awaiting review
            </span>
          </div>
          <button onClick={() => onGoTab("concerns")} className="text-xs font-semibold" style={{ color: "var(--brand-dark)" }}>Review →</button>
        </div>
      )}

      <div className="flex items-center justify-between mb-3">
        <h2 className="display text-xl" style={{ color: "var(--ink)" }}>NEXT UP ON THE BOARD</h2>
        <button onClick={() => onGoTab("add-activity")} className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-lg text-white" style={{ background: "var(--brand)" }}>
          <Plus size={15} /> Post activity
        </button>
      </div>
      {upcoming.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Nothing posted yet — head to the Engagement Board to add one.</p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {upcoming.slice(0, 3).map((a, i) => <ActivityCard key={a.id} activity={a} index={i} onOpen={() => onOpenActivity(a)} />)}
        </div>
      )}
    </div>
  );
}

/* ---------------- ACTIVITIES ---------------- */
function ActivitiesTab({ upcoming, past, onOpen, setTab }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="display text-2xl" style={{ color: "var(--ink)" }}>UPCOMING</h2>
        <button onClick={() => setTab("add-activity")} className="flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-lg text-white" style={{ background: "var(--brand)" }}>
          <Plus size={15} /> Post activity
        </button>
      </div>
      {upcoming.length === 0 ? (
        <EmptyState onGoAdd={() => setTab("add-activity")} />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
          {upcoming.map((a, i) => <ActivityCard key={a.id} activity={a} index={i} onOpen={() => onOpen(a)} />)}
        </div>
      )}
      {past.length > 0 && (
        <>
          <h2 className="display text-2xl mb-4" style={{ color: "var(--ink)" }}>ARCHIVE</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {past.map((a, i) => <ActivityCard key={a.id} activity={a} index={i} onOpen={() => onOpen(a)} faded />)}
          </div>
        </>
      )}
    </div>
  );
}

function EmptyState({ onGoAdd }) {
  return (
    <div className="bg-white/70 border-2 border-dashed border-black/10 rounded-xl p-10 text-center mb-10">
      <Pin className="mx-auto mb-3" size={26} color="var(--muted)" />
      <p className="font-semibold" style={{ color: "var(--ink)" }}>The board is empty</p>
      <p className="text-sm text-[var(--muted)] mt-1 mb-4">Post the first team building session, game, or sports event.</p>
      <button onClick={onGoAdd} className="inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg text-white" style={{ background: "var(--brand)" }}>
        <Plus size={15} /> Post an activity
      </button>
    </div>
  );
}

function ActivityCard({ activity, index, onOpen, faded }) {
  const cat = CATEGORIES[activity.category] || CATEGORIES["Team Building"];
  const Icon = cat.icon;
  const filled = activity.participants.length;
  const cap = Number(activity.capacity) || 0;
  return (
    <button onClick={onOpen} className="pin-card text-left bg-white rounded-lg p-4 shadow-md border border-black/5 relative"
      style={{ transform: `rotate(${rot(index)})`, opacity: faded ? 0.75 : 1 }}>
      <span className="pin-dot" style={{ background: cat.color }} />
      <div className="flex items-center justify-between mb-2">
        <span className="mono text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: cat.color + "22", color: cat.color }}>
          {cat.tag} · {activity.category.toUpperCase()}
        </span>
        <Icon size={16} color={cat.color} />
      </div>
      <h3 className="font-bold text-[15px] leading-snug mb-1.5" style={{ color: "var(--ink)" }}>{activity.title}</h3>
      <div className="flex items-center gap-1 text-xs text-[var(--muted)] mb-1"><Calendar size={12} /> {fmtDate(activity.date)}</div>
      {activity.location && <div className="flex items-center gap-1 text-xs text-[var(--muted)] mb-2"><MapPin size={12} /> {activity.location}</div>}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-black/5">
        <span className="mono text-xs" style={{ color: "var(--ink)" }}>{filled}{cap ? `/${cap}` : ""} signed up</span>
        <ChevronRight size={14} color="var(--muted)" />
      </div>
    </button>
  );
}

function AddActivityForm({ onSubmit }) {
  const [form, setForm] = useState({ title: "", category: "Team Building", date: todayStr(), location: "", department: "All Departments", capacity: "", description: "" });
  const canSubmit = form.title.trim() && form.date;
  return (
    <div className="max-w-xl mx-auto bg-white rounded-xl shadow-sm border border-black/5 p-6 sm:p-8">
      <h2 className="display text-2xl mb-1" style={{ color: "var(--ink)" }}>POST A NEW ACTIVITY</h2>
      <p className="text-sm text-[var(--muted)] mb-6">Pin something to the board for your team to join.</p>
      <div className="space-y-4">
        <Field label="Activity name"><input className="input" style={inputStyle} placeholder="e.g. Friday Floor Trivia Night" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Category">
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(CATEGORIES).map(([name, cfg]) => (
              <button key={name} type="button" onClick={() => setForm({ ...form, category: name })}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border-2"
                style={{ borderColor: form.category === name ? cfg.color : "transparent", background: form.category === name ? cfg.color + "18" : "#F7F5F0", color: "var(--ink)" }}>
                <cfg.icon size={15} color={cfg.color} /> {name}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><input type="date" className="input" style={inputStyle} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <Field label="Capacity (optional)"><input type="number" min="0" className="input" style={inputStyle} placeholder="e.g. 20" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
        </div>
        <Field label="Location"><input className="input" style={inputStyle} placeholder="e.g. Breakroom, or Riverside Park" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
        <Field label="Department">
          <select className="input" style={inputStyle} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
            {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
        <Field label="Description (optional)"><textarea className="input" style={{ ...inputStyle, minHeight: 80, resize: "vertical" }} placeholder="What's the plan?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <button disabled={!canSubmit} onClick={() => canSubmit && onSubmit(form)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-sm mt-2"
          style={{ background: canSubmit ? "var(--brand)" : "#e6e1d6", color: canSubmit ? "white" : "#a8a196", cursor: canSubmit ? "pointer" : "not-allowed" }}>
          <Pin size={16} /> Pin to the board
        </button>
      </div>
    </div>
  );
}

function ActivityModal({ activity, onClose, onAddParticipant, onRemoveParticipant, onRate, onDelete }) {
  const [name, setName] = useState("");
  const [dept, setDept] = useState(DEPARTMENTS[0]);
  const cat = CATEGORIES[activity.category] || CATEGORIES["Team Building"];
  const isPast = activity.date < todayStr();
  const cap = Number(activity.capacity) || 0;
  const full = cap > 0 && activity.participants.length >= cap;
  return (
    <div className="fixed inset-0 bg-black/40 z-50 sm:flex sm:items-center sm:justify-center sm:p-4" onClick={onClose}>
      <div className="sheet-in bg-white rounded-t-2xl sm:rounded-xl w-full sm:max-w-lg max-h-[88vh] sm:max-h-[85vh] overflow-y-auto scrollbar-thin shadow-2xl absolute bottom-0 left-0 right-0 sm:relative" onClick={(e) => e.stopPropagation()}>
        <div className="w-10 h-1 rounded-full bg-black/10 mx-auto mt-2.5 mb-1 sm:hidden" />
        <div className="p-5 sm:p-6 border-b border-black/5 flex items-start justify-between gap-3" style={{ background: cat.color + "12" }}>
          <div>
            <span className="mono text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: cat.color + "30", color: cat.color }}>{activity.category.toUpperCase()}</span>
            <h2 className="display text-2xl mt-2" style={{ color: "var(--ink)" }}>{activity.title}</h2>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-[var(--muted)]">
              <span className="flex items-center gap-1"><Calendar size={12} /> {fmtDate(activity.date)}</span>
              {activity.location && <span className="flex items-center gap-1"><MapPin size={12} /> {activity.location}</span>}
              <span className="flex items-center gap-1"><Users size={12} /> {activity.department}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-black/5 shrink-0"><X size={18} /></button>
        </div>
        <div className="p-5 sm:p-6">
          {activity.description && <p className="text-sm text-[var(--ink)]/80 mb-5 leading-relaxed">{activity.description}</p>}
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm flex items-center gap-1.5" style={{ color: "var(--ink)" }}><ClipboardList size={15} /> Sign-ups ({activity.participants.length}{cap ? `/${cap}` : ""})</h3>
            {isPast && <span className="mono text-[10px] text-[var(--muted)]">rate morale impact ↓</span>}
          </div>
          {!isPast && (
            <div className="flex gap-2 mb-4">
              <input placeholder="Employee name" value={name} onChange={(e) => setName(e.target.value)} style={{ ...inputStyle, flex: 1.4 }} />
              <select value={dept} onChange={(e) => setDept(e.target.value)} style={{ ...inputStyle, flex: 1 }}>{DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
              <button disabled={!name.trim() || full} onClick={() => { onAddParticipant(activity.id, name.trim(), dept); setName(""); }} className="px-3 rounded-lg text-white shrink-0" style={{ background: full ? "#c9c2b3" : "var(--sage)" }}><UserPlus size={16} /></button>
            </div>
          )}
          {activity.participants.length === 0 ? <p className="text-sm text-[var(--muted)] italic">No one's signed up yet.</p> : (
            <ul className="space-y-2">
              {activity.participants.map((p) => (
                <li key={p.id} className="flex items-center justify-between bg-[#F7F5F0] rounded-lg px-3 py-2">
                  <div><div className="text-sm font-semibold" style={{ color: "var(--ink)" }}>{p.name}</div><div className="text-[11px] text-[var(--muted)]">{p.department}</div></div>
                  <div className="flex items-center gap-2">
                    {isPast ? <StarRating value={p.score || 0} onChange={(n) => onRate(activity.id, p.id, n)} /> : <button onClick={() => onRemoveParticipant(activity.id, p.id)}><Trash2 size={14} color="var(--muted)" /></button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button onClick={() => onDelete(activity.id)} className="w-full mt-6 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-lg" style={{ color: "var(--coral)", background: "#E8604C14" }}>
            <Trash2 size={13} /> Remove this activity
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- TASKS ---------------- */
function TasksTab({ tasks, onAdd, onToggle, onDelete }) {
  const [form, setForm] = useState({ title: "", department: DEPARTMENTS[1], assignee: "", dueDate: todayStr() });
  const [filter, setFilter] = useState("open");
  const canAdd = form.title.trim();
  const visible = tasks
    .filter((t) => filter === "all" ? true : filter === "open" ? !t.done : t.done)
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  return (
    <div>
      <h2 className="display text-2xl mb-1" style={{ color: "var(--ink)" }}>TASKS &amp; SHIFT CHECKLIST</h2>
      <p className="text-sm text-[var(--muted)] mb-6">Assign what needs doing, and see what's on track.</p>

      <div className="bg-white rounded-xl shadow-sm border border-black/5 p-5 mb-6">
        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <Field label="Task"><input style={inputStyle} placeholder="e.g. Restock front tables" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Assigned to"><input style={inputStyle} placeholder="Employee name or 'Whole team'" value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })} /></Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <Field label="Department">
            <select style={inputStyle} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>{DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}</select>
          </Field>
          <Field label="Due date"><input type="date" style={inputStyle} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></Field>
        </div>
        <button disabled={!canAdd} onClick={() => { if (canAdd) { onAdd(form); setForm({ ...form, title: "", assignee: "" }); } }}
          className="flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg text-white"
          style={{ background: canAdd ? "var(--brand)" : "#e6e1d6", color: canAdd ? "white" : "#a8a196" }}>
          <Plus size={15} /> Add task
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        {["open", "done", "all"].map((f) => (
          <button key={f} onClick={() => setFilter(f)} className="px-3 py-1.5 rounded-full text-xs font-semibold capitalize"
            style={{ background: filter === f ? "var(--ink)" : "white", color: filter === f ? "white" : "var(--ink)", border: "1px solid #e6e1d6" }}>{f}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">Nothing here.</p>
      ) : (
        <ul className="space-y-2">
          {visible.map((t) => {
            const overdue = !t.done && t.dueDate && t.dueDate < todayStr();
            return (
              <li key={t.id} className="bg-white rounded-lg border border-black/5 px-4 py-3 flex items-center justify-between gap-3">
                <button onClick={() => onToggle(t.id)} className="flex items-center gap-3 flex-1 text-left">
                  {t.done ? <CheckCircle size={20} color="var(--sage)" /> : <Circle size={20} color={overdue ? "var(--coral)" : "var(--muted)"} />}
                  <div>
                    <div className="text-sm font-semibold" style={{ color: "var(--ink)", textDecoration: t.done ? "line-through" : "none", opacity: t.done ? 0.55 : 1 }}>{t.title}</div>
                    <div className="text-[11px] text-[var(--muted)] flex gap-2 flex-wrap">
                      <span>{t.assignee || "Unassigned"}</span><span>·</span><span>{t.department}</span>
                      {t.dueDate && <><span>·</span><span style={{ color: overdue ? "var(--coral)" : "var(--muted)", fontWeight: overdue ? 700 : 400 }}>{overdue ? "Overdue " : "Due "}{fmtDate(t.dueDate)}</span></>}
                    </div>
                  </div>
                </button>
                <button onClick={() => onDelete(t.id)}><Trash2 size={14} color="var(--muted)" /></button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------------- PULSE ---------------- */
function PulseTab({ entries, trend, onAdd }) {
  const [mood, setMood] = useState(0);
  const [comment, setComment] = useState("");
  const [dept, setDept] = useState(DEPARTMENTS[1]);
  const [anon, setAnon] = useState(true);
  const [name, setName] = useState("");

  const submit = () => {
    if (!mood) return;
    onAdd({ mood, comment, department: dept, name: anon ? null : (name.trim() || null) });
    setMood(0); setComment(""); setName("");
  };

  const recent = [...entries].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8);

  return (
    <div>
      <h2 className="display text-2xl mb-1" style={{ color: "var(--ink)" }}>PULSE CHECK</h2>
      <p className="text-sm text-[var(--muted)] mb-6">A quick, honest read on how the team's feeling — not a performance review.</p>

      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-5 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-black/5 p-5">
          <Field label="How's it feeling today?">
            <div className="py-1"><StarRating value={mood} onChange={setMood} size={26} /></div>
          </Field>
          <div className="grid sm:grid-cols-2 gap-3 my-3">
            <Field label="Department"><select style={inputStyle} value={dept} onChange={(e) => setDept(e.target.value)}>{DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
            <Field label="Name" hint={anon ? "Hidden while submitting anonymously" : "Only you and managers see this"}>
              <input style={{ ...inputStyle, opacity: anon ? 0.5 : 1 }} disabled={anon} placeholder="Optional" value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm mb-3" style={{ color: "var(--ink)" }}>
            <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Submit anonymously
          </label>
          <Field label="Anything you'd like to add? (optional)"><textarea style={{ ...inputStyle, minHeight: 60 }} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
          <button onClick={submit} disabled={!mood} className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 rounded-lg font-bold text-sm"
            style={{ background: mood ? "var(--marigold)" : "#e6e1d6", color: mood ? "#22283B" : "#a8a196" }}>
            <Smile size={16} /> Send check-in
          </button>
        </div>
        <MiniTrend data={trend} color="var(--marigold)" label="Team mood · last 14 days" />
      </div>

      <h3 className="font-bold text-sm mb-3" style={{ color: "var(--ink)" }}>RECENT CHECK-INS</h3>
      {recent.length === 0 ? <p className="text-sm text-[var(--muted)]">No check-ins yet.</p> : (
        <ul className="space-y-2">
          {recent.map((e) => (
            <li key={e.id} className="bg-white rounded-lg border border-black/5 px-4 py-3 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1"><StarRating value={e.mood} readOnly size={13} /><span className="text-[11px] text-[var(--muted)]">{e.department}</span></div>
                {e.comment && <p className="text-sm text-[var(--ink)]/80">{e.comment}</p>}
              </div>
              <span className="text-[11px] text-[var(--muted)] shrink-0">{e.name || "Anonymous"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- CSAT ---------------- */
function CsatTab({ entries, trend, onAdd }) {
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [dept, setDept] = useState(DEPARTMENTS[1]);
  const [loggedBy, setLoggedBy] = useState("");

  const submit = () => {
    if (!score) return;
    onAdd({ score, comment, department: dept, loggedBy: loggedBy.trim() || null });
    setScore(0); setComment(""); setLoggedBy("");
  };
  const recent = [...entries].sort((a, b) => b.id.localeCompare(a.id)).slice(0, 8);

  return (
    <div>
      <h2 className="display text-2xl mb-1" style={{ color: "var(--ink)" }}>CUSTOMER SATISFACTION</h2>
      <p className="text-sm text-[var(--muted)] mb-6">Log how customer interactions are going, shift by shift.</p>

      <div className="grid lg:grid-cols-[1.1fr_1fr] gap-5 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-black/5 p-5">
          <Field label="How did it go?"><div className="py-1"><StarRating value={score} onChange={setScore} size={26} /></div></Field>
          <div className="grid sm:grid-cols-2 gap-3 my-3">
            <Field label="Department"><select style={inputStyle} value={dept} onChange={(e) => setDept(e.target.value)}>{DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}</select></Field>
            <Field label="Logged by (optional)"><input style={inputStyle} value={loggedBy} onChange={(e) => setLoggedBy(e.target.value)} /></Field>
          </div>
          <Field label="Notes (optional)"><textarea style={{ ...inputStyle, minHeight: 60 }} placeholder="What happened? Compliment, complaint, anything worth flagging" value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
          <button onClick={submit} disabled={!score} className="w-full mt-4 flex items-center justify-center gap-2 py-2.5 rounded-lg font-bold text-sm"
            style={{ background: score ? "var(--slate)" : "#e6e1d6", color: "white" }}>
            <ThumbsUp size={16} /> Log score
          </button>
        </div>
        <MiniTrend data={trend} color="var(--slate)" label="Customer satisfaction · last 14 days" />
      </div>

      <h3 className="font-bold text-sm mb-3" style={{ color: "var(--ink)" }}>RECENT ENTRIES</h3>
      {recent.length === 0 ? <p className="text-sm text-[var(--muted)]">No entries yet.</p> : (
        <ul className="space-y-2">
          {recent.map((e) => (
            <li key={e.id} className="bg-white rounded-lg border border-black/5 px-4 py-3 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1"><StarRating value={e.score} readOnly size={13} /><span className="text-[11px] text-[var(--muted)]">{e.department}</span></div>
                {e.comment && <p className="text-sm text-[var(--ink)]/80">{e.comment}</p>}
              </div>
              <span className="text-[11px] text-[var(--muted)] shrink-0">{e.loggedBy || "—"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------- CONCERNS / SAFE SPACE ---------------- */
function ConcernsTab({ entries, onAdd, onUpdate }) {
  const [category, setCategory] = useState(CONCERN_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [anon, setAnon] = useState(true);
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    if (!description.trim()) return;
    onAdd({ category, description: description.trim(), name: anon ? null : (name.trim() || null) });
    setDescription(""); setName(""); setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  const sorted = [...entries].sort((a, b) => (a.status === "Resolved") - (b.status === "Resolved") || b.id.localeCompare(a.id));

  return (
    <div>
      <div className="flex items-center gap-2 mb-1">
        <Lock size={18} color="var(--brand-dark)" />
        <h2 className="display text-2xl" style={{ color: "var(--ink)" }}>SAFE SPACE</h2>
      </div>
      <p className="text-sm text-[var(--muted)] mb-6 max-w-2xl">
        A place to raise a safety issue, a concern about how you're being treated, or anything getting in the way of feeling okay at work.
        Choose anonymous and nothing identifying you is stored. This isn't a substitute for emergency services — if anyone is in immediate danger, call local emergency services first.
      </p>

      <div className="bg-white rounded-xl border border-black/10 p-5 mb-8 max-w-2xl" style={{ borderStyle: "dashed" }}>
        <Field label="What's this about">
          <div className="flex flex-wrap gap-2">
            {CONCERN_CATEGORIES.map((c) => (
              <button key={c} type="button" onClick={() => setCategory(c)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold"
                style={{ background: category === c ? "var(--brand-dark)" : "#F7F5F0", color: category === c ? "white" : "var(--ink)" }}>{c}</button>
            ))}
          </div>
        </Field>
        <div className="my-4"><Field label="Tell us what's going on"><textarea style={{ ...inputStyle, minHeight: 100 }} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Share as much or as little as you're comfortable with." /></Field></div>
        <label className="flex items-center gap-2 text-sm mb-3" style={{ color: "var(--ink)" }}>
          <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} /> Submit anonymously
        </label>
        {!anon && <div className="mb-4"><Field label="Your name" hint="Only visible to store managers"><input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} /></Field></div>}
        <button onClick={submit} disabled={!description.trim()} className="flex items-center gap-2 px-4 py-2.5 rounded-lg font-bold text-sm text-white"
          style={{ background: description.trim() ? "var(--brand-dark)" : "#c9c2b3" }}>
          <Lock size={15} /> Submit confidentially
        </button>
        {submitted && <p className="text-xs mt-2 font-medium" style={{ color: "var(--sage)" }}>Received — thank you for speaking up.</p>}
      </div>

      <h3 className="font-bold text-sm mb-3 flex items-center gap-1.5" style={{ color: "var(--ink)" }}><ShieldAlert size={15} /> MANAGER REVIEW</h3>
      {sorted.length === 0 ? <p className="text-sm text-[var(--muted)]">Nothing submitted yet.</p> : (
        <ul className="space-y-3">
          {sorted.map((c) => (
            <li key={c.id} className="bg-white rounded-lg border border-black/5 p-4">
              <div className="flex items-start justify-between gap-3 mb-2 flex-wrap">
                <div>
                  <span className="mono text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: "#0B1F2E14", color: "var(--brand-dark)" }}>{c.category.toUpperCase()}</span>
                  <span className="text-[11px] text-[var(--muted)] ml-2">{fmtDate(c.date)} · {c.name || "Anonymous"}</span>
                </div>
                <select value={c.status} onChange={(e) => onUpdate(c.id, { status: e.target.value })}
                  className="text-xs font-semibold rounded-full px-2.5 py-1 border"
                  style={{
                    borderColor: c.status === "Open" ? "var(--coral)" : c.status === "In Review" ? "var(--marigold)" : "var(--sage)",
                    color: c.status === "Open" ? "var(--coral)" : c.status === "In Review" ? "var(--marigold)" : "var(--sage)",
                  }}>
                  {CONCERN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <p className="text-sm text-[var(--ink)]/85 mb-2">{c.description}</p>
              <textarea placeholder="Manager notes (follow-up steps, resolution...)" value={c.managerNote} onChange={(e) => onUpdate(c.id, { managerNote: e.target.value })}
                style={{ ...inputStyle, minHeight: 44, fontSize: 12.5 }} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
