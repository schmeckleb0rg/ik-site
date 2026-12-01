"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import type { Reminder } from "@/lib/supabase";
import { formatDateTime } from "@/lib/format";

const inp = "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500";

const BLANK = { title: "", body: "", remind_at: "" };

export default function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...BLANK });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "upcoming" | "done">("upcoming");
  const [fetchError, setFetchError] = useState("");
  const [saveError, setSaveError] = useState("");

  async function fetchReminders() {
    const { data, error } = await supabase.from("reminders").select("*").order("remind_at", { ascending: true, nullsFirst: false });
    if (error) {
      setFetchError("Failed to load reminders. Please try refreshing.");
    } else {
      setFetchError("");
    }
    setReminders((data ?? []) as Reminder[]);
    setLoading(false);
  }

  useEffect(() => { fetchReminders(); }, []);

  function startEdit(r: Reminder) {
    setEditingId(r.id);
    setForm({
      title: r.title,
      body: r.body ?? "",
      remind_at: r.remind_at ? new Date(r.remind_at).toISOString().slice(0, 16) : "",
    });
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...BLANK });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSaving(true);
    setSaveError("");
    const payload = {
      title: form.title.trim(),
      body: form.body || null,
      remind_at: form.remind_at ? new Date(form.remind_at).toISOString() : null,
    };
    const { error } = editingId
      ? await supabase.from("reminders").update(payload).eq("id", editingId)
      : await supabase.from("reminders").insert({ ...payload, completed: false });
    setSaving(false);
    if (error) {
      setSaveError("Failed to save reminder. Please try again.");
      return;
    }
    cancelForm();
    await fetchReminders();
  }

  async function toggleComplete(r: Reminder) {
    const updated = !r.completed;
    await supabase.from("reminders").update({ completed: updated }).eq("id", r.id);
    setReminders((prev) => prev.map((x) => x.id === r.id ? { ...x, completed: updated } : x));
  }

  async function handleDelete(id: string) {
    await supabase.from("reminders").delete().eq("id", id);
    setReminders((prev) => prev.filter((r) => r.id !== id));
    setConfirmDeleteId(null);
  }

  const now = new Date();

  function isOverdue(r: Reminder) {
    return !r.completed && r.remind_at && new Date(r.remind_at) < now;
  }

  const filtered = useMemo(() => {
    if (filter === "upcoming") return reminders.filter((r) => !r.completed);
    if (filter === "done") return reminders.filter((r) => r.completed);
    return reminders;
  }, [reminders, filter]);

  if (loading) return <div className="py-20 text-center text-slate-400">Loading…</div>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Reminders</h1>
        <button
          onClick={() => { setEditingId(null); setForm({ ...BLANK }); setShowForm(true); }}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
        >
          + Reminder
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-5">
        {(["upcoming", "done", "all"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
              filter === f ? "bg-indigo-600 text-white" : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {fetchError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{fetchError}</div>
      )}

      {filtered.length === 0 && !fetchError && (
        <div className="text-center py-20 text-slate-400 text-sm">
          {filter === "upcoming" ? "No upcoming reminders." : filter === "done" ? "No completed reminders." : "No reminders yet."}
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((r) => {
          const overdue = isOverdue(r);
          return (
            <div
              key={r.id}
              className={`glass-card p-4 flex gap-3 items-start ${overdue ? "border-red-300" : ""}`}
              style={overdue ? { borderColor: "rgba(239,68,68,0.4)" } : {}}
            >
              {/* Checkbox */}
              <button
                onClick={() => toggleComplete(r)}
                className={`flex-shrink-0 w-5 h-5 mt-0.5 rounded-full border-2 transition-colors ${
                  r.completed
                    ? "bg-indigo-600 border-indigo-600"
                    : overdue
                    ? "border-red-400 hover:border-red-500"
                    : "border-slate-300 hover:border-indigo-400"
                }`}
              >
                {r.completed && (
                  <svg viewBox="0 0 12 12" fill="none" className="w-full h-full p-0.5">
                    <polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>

              <div className="flex-1 min-w-0">
                <div className={`font-semibold text-sm ${r.completed ? "line-through text-slate-400" : overdue ? "text-red-700" : "text-slate-800"}`}>
                  {overdue && <span className="mr-1">⚠</span>}
                  {r.title}
                </div>
                {r.body && <p className={`text-xs mt-0.5 ${r.completed ? "text-slate-300" : "text-slate-500"}`}>{r.body}</p>}
                {r.remind_at && (
                  <div className={`text-xs mt-1 font-medium ${overdue ? "text-red-500" : r.completed ? "text-slate-300" : "text-slate-400"}`}>
                    {formatDateTime(r.remind_at)}
                  </div>
                )}
              </div>

              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => startEdit(r)} className="text-xs text-slate-400 hover:text-indigo-600 transition-colors">Edit</button>
                <button onClick={() => setConfirmDeleteId(r.id)} className="text-xs text-red-300 hover:text-red-500 transition-colors">×</button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={(e) => { if (e.target === e.currentTarget) cancelForm(); }}>
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">{editingId ? "Edit Reminder" : "New Reminder"}</h2>
              <button onClick={cancelForm} className="text-slate-400 hover:text-slate-600 text-2xl w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200">×</button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {saveError && (
                <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{saveError}</div>
              )}
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Title *</label>
                <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Reminder title" autoFocus className={inp} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Notes</label>
                <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Optional details" rows={2} className={`${inp} resize-none`} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Date & Time</label>
                <input type="datetime-local" value={form.remind_at} onChange={(e) => setForm({ ...form, remind_at: e.target.value })} className={inp} />
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-lg text-sm disabled:opacity-50">
                  {saving ? "Saving…" : editingId ? "Save Changes" : "Add Reminder"}
                </button>
                <button type="button" onClick={cancelForm} className="text-slate-500 hover:text-slate-700 text-sm px-3 py-2">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-base font-semibold text-slate-800 mb-2">Delete Reminder?</h2>
            <p className="text-sm text-slate-500 mb-6">This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
              <button onClick={() => handleDelete(confirmDeleteId)} className="px-4 py-2 text-sm bg-red-500 text-white font-semibold rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
