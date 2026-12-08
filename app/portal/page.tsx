import Link from "next/link";
import { createServiceClient } from "@/lib/supabase-server";
import { formatCurrency, formatDateTime } from "@/lib/format";

async function getStats() {
  const db = createServiceClient();
  const now = new Date();
  const year = now.getFullYear();
  const yearStart = `${year}-01-01`;

  const [expensesRes, remindersRes, todosRes] = await Promise.all([
    db.from("expenses").select("amount, date").gte("date", yearStart),
    db.from("reminders").select("id, title, remind_at, completed").eq("completed", false).order("remind_at", { ascending: true }).limit(5),
    db.from("todo_items").select("id, completed").eq("completed", false),
  ]);

  const ytdExpenses = (expensesRes.data ?? []).reduce((s: number, e: { amount: number }) => s + e.amount, 0);
  const upcomingReminders = remindersRes.data ?? [];
  const openTodos = (todosRes.data ?? []).length;

  return { ytdExpenses, upcomingReminders, openTodos };
}

const hour = new Date().getHours();
const greeting =
  hour >= 4 && hour < 12 ? "Good Morning" :
  hour >= 12 && hour < 17 ? "Good Afternoon" :
  "Good Evening";

const quickLinks = [
  { href: "/portal/expenses", label: "Expenses", desc: "Track & tally business expenses", color: "#6366F1" },
  { href: "/portal/todos", label: "To-Dos", desc: "Manage your task lists", color: "#10B981" },
  { href: "/portal/projects", label: "Projects", desc: "Freeform project canvas", color: "#8B5CF6" },
  { href: "/portal/ideas", label: "Ideas", desc: "Capture and connect ideas", color: "#F59E0B" },
  { href: "/portal/contacts", label: "Contacts", desc: "Top contacts & rolodex", color: "#3B82F6" },
  { href: "/portal/reminders", label: "Reminders", desc: "Scheduled reminders", color: "#EF4444" },
];

export default async function PortalHome() {
  const { ytdExpenses, upcomingReminders, openTodos } = await getStats();

  return (
    <div>
      {/* Greeting */}
      <div className="mb-8">
        <h1
          className="text-4xl sm:text-5xl font-bold text-slate-800"
          style={{ fontFamily: "var(--font-cormorant), serif", fontStyle: "italic" }}
        >
          {greeting}, Ian
        </h1>
        <p className="text-slate-500 mt-1 text-sm">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        <div className="glass-card p-4">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">YTD Expenses</div>
          <div className="text-xl font-bold text-slate-800">{formatCurrency(ytdExpenses)}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Open To-Dos</div>
          <div className="text-xl font-bold text-slate-800">{openTodos}</div>
        </div>
        <div className="glass-card p-4">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Upcoming</div>
          <div className="text-xl font-bold text-slate-800">{upcomingReminders.length} reminder{upcomingReminders.length !== 1 ? "s" : ""}</div>
        </div>
      </div>

      {/* Quick nav grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
        {quickLinks.map(({ href, label, desc, color }) => (
          <Link
            key={href}
            href={href}
            className="glass-card p-5 hover:scale-[1.02] transition-transform group"
          >
            <div
              className="w-8 h-1 rounded-full mb-3 transition-all group-hover:w-12"
              style={{ background: color }}
            />
            <div className="font-semibold text-slate-800 mb-1">{label}</div>
            <div className="text-xs text-slate-500">{desc}</div>
          </Link>
        ))}
      </div>

      {/* Upcoming reminders preview */}
      {upcomingReminders.length > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800">Upcoming Reminders</h2>
            <Link href="/portal/reminders" className="text-xs text-indigo-500 hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-2">
            {upcomingReminders.map((r: { id: string; title: string; remind_at: string | null; completed: boolean }) => (
              <div key={r.id} className="flex items-center gap-3 py-2 border-b border-slate-100 last:border-0">
                <div className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />
                <span className="text-sm text-slate-700 flex-1">{r.title}</span>
                {r.remind_at && (
                  <span className="text-xs text-slate-400 flex-shrink-0">{formatDateTime(r.remind_at)}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
