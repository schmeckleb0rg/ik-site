"use client";

import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import type { Contact } from "@/lib/supabase";

const BLANK: Omit<Contact, "id" | "created_at"> = {
  name: "", title: null, company: null, email: null, phone: null, notes: null, priority: false,
};

const inp = "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500";

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...BLANK });
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [saveError, setSaveError] = useState("");

  async function fetchContacts() {
    const { data, error } = await supabase.from("contacts").select("*").order("priority", { ascending: false }).order("name");
    if (error) {
      setFetchError("Failed to load contacts. Please try refreshing.");
    } else {
      setFetchError("");
    }
    setContacts((data ?? []) as Contact[]);
    setLoading(false);
  }

  useEffect(() => { fetchContacts(); }, []);

  function startEdit(c: Contact) {
    setEditingId(c.id);
    setForm({ name: c.name, title: c.title, company: c.company, email: c.email, phone: c.phone, notes: c.notes, priority: c.priority });
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...BLANK });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setSaveError("");
    const payload = { name: form.name.trim(), title: form.title || null, company: form.company || null, email: form.email || null, phone: form.phone || null, notes: form.notes || null, priority: form.priority };
    const { error } = editingId
      ? await supabase.from("contacts").update(payload).eq("id", editingId)
      : await supabase.from("contacts").insert(payload);
    setSaving(false);
    if (error) {
      setSaveError("Failed to save contact. Please try again.");
      return;
    }
    cancelForm();
    await fetchContacts();
  }

  async function togglePriority(c: Contact) {
    await supabase.from("contacts").update({ priority: !c.priority }).eq("id", c.id);
    setContacts((prev) => prev.map((x) => x.id === c.id ? { ...x, priority: !x.priority } : x));
  }

  async function handleDelete(id: string) {
    await supabase.from("contacts").delete().eq("id", id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setConfirmDeleteId(null);
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return contacts;
    const q = search.toLowerCase();
    return contacts.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      (c.company ?? "").toLowerCase().includes(q) ||
      (c.title ?? "").toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const starred = filtered.filter((c) => c.priority);
  const rest = filtered.filter((c) => !c.priority);

  function ContactCard({ c }: { c: Contact }) {
    const initials = c.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();
    return (
      <div className="glass-card p-4 flex flex-col gap-3 group">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 text-sm font-semibold text-white">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-slate-800 text-sm truncate">{c.name}</div>
            {c.title && <div className="text-xs text-slate-500 truncate">{c.title}</div>}
            {c.company && <div className="text-xs text-indigo-500 font-medium truncate">{c.company}</div>}
          </div>
          <button onClick={() => togglePriority(c)} className={`flex-shrink-0 text-lg leading-none transition-colors ${c.priority ? "text-amber-400" : "text-slate-200 hover:text-amber-400"}`} title={c.priority ? "Unstar" : "Star"}>
            ★
          </button>
        </div>

        {(c.email || c.phone) && (
          <div className="space-y-0.5">
            {c.email && (
              <a href={`mailto:${c.email}`} className="flex items-center gap-2 text-xs text-slate-600 hover:text-indigo-600 truncate">
                <svg className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                {c.email}
              </a>
            )}
            {c.phone && (
              <a href={`tel:${c.phone}`} className="flex items-center gap-2 text-xs text-slate-600 hover:text-indigo-600">
                <svg className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                {c.phone}
              </a>
            )}
          </div>
        )}

        {c.notes && <p className="text-xs text-slate-400 italic">{c.notes}</p>}

        <div className="flex gap-3 pt-1 border-t border-white/30">
          <button onClick={() => startEdit(c)} className="text-xs text-slate-500 hover:text-indigo-600 font-medium transition-colors">Edit</button>
          <button onClick={() => setConfirmDeleteId(c.id)} className="text-xs text-red-400 hover:text-red-600 font-medium transition-colors">Delete</button>
        </div>
      </div>
    );
  }

  if (loading) return <div className="py-20 text-center text-slate-400">Loading…</div>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Contacts</h1>
        <div className="flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contacts…"
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44"
          />
          <button
            onClick={() => { setEditingId(null); setForm({ ...BLANK }); setShowForm(true); }}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
          >
            + Contact
          </button>
        </div>
      </div>

      {fetchError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{fetchError}</div>
      )}

      {filtered.length === 0 && !fetchError && (
        <div className="text-center py-20 text-slate-400 text-sm">
          {search ? "No contacts match your search." : "No contacts yet. Add your first contact."}
        </div>
      )}

      {starred.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-semibold text-amber-500 uppercase tracking-widest mb-3">Starred</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {starred.map((c) => <ContactCard key={c.id} c={c} />)}
          </div>
        </div>
      )}

      {rest.length > 0 && (
        <div>
          {starred.length > 0 && <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">All Contacts</h2>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {rest.map((c) => <ContactCard key={c.id} c={c} />)}
          </div>
        </div>
      )}

      {/* Add / Edit modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={(e) => { if (e.target === e.currentTarget) cancelForm(); }}>
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">{editingId ? "Edit Contact" : "New Contact"}</h2>
              <button onClick={cancelForm} className="text-slate-400 hover:text-slate-600 text-2xl w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200">×</button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3">
              {saveError && (
                <div className="p-2 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{saveError}</div>
              )}
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Title</label>
                  <input value={form.title ?? ""} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Job title" className={inp} />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Company</label>
                  <input value={form.company ?? ""} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Company" className={inp} />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Email</label>
                  <input type="email" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" className={inp} />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Phone</label>
                  <input type="tel" value={form.phone ?? ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 (555) 000-0000" className={inp} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Notes</label>
                <input value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Notes (optional)" className={inp} />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="priority" checked={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.checked })} className="w-4 h-4 rounded border-slate-300 accent-indigo-500" />
                <label htmlFor="priority" className="text-sm text-slate-700">Star this contact</label>
              </div>
              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2 rounded-lg text-sm disabled:opacity-50">
                  {saving ? "Saving…" : editingId ? "Save Changes" : "Add Contact"}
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
            <h2 className="text-base font-semibold text-slate-800 mb-2">Delete Contact?</h2>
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
