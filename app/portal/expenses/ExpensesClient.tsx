"use client";

import { useState, useMemo, useRef } from "react";
import { EXPENSE_CATEGORIES } from "@/lib/supabase";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Expense } from "@/lib/supabase";
import * as XLSX from "xlsx";
import { fetchExpenses as fetchExpensesAction, createExpense, updateExpense, deleteExpense } from "@/app/portal/actions";

const BLANK = {
  date: new Date().toISOString().split("T")[0],
  category: EXPENSE_CATEGORIES[0] as string,
  description: "",
  vendor: "",
  amount: "",
  notes: "",
};

const CAT_COLORS: Record<string, { badge: string; cardBg: string; labelColor: string; btnBorder: string }> = {
  Administration: { badge: "bg-amber-100 text-amber-700",   cardBg: "linear-gradient(135deg, rgba(201,147,58,0.10) 0%, rgba(255,245,200,0.14) 100%)", labelColor: "text-amber-700",  btnBorder: "border-[#c9933a] text-[#c9933a] hover:bg-[#c9933a]/10" },
  Advertising:    { badge: "bg-blue-100 text-blue-700",      cardBg: "linear-gradient(135deg, rgba(26,32,53,0.09) 0%, rgba(210,225,255,0.14) 100%)",  labelColor: "text-blue-700",   btnBorder: "border-blue-400 text-blue-500 hover:bg-blue-50" },
  Travel:         { badge: "bg-emerald-100 text-emerald-700",cardBg: "linear-gradient(135deg, rgba(16,100,70,0.09) 0%, rgba(200,245,225,0.14) 100%)", labelColor: "text-emerald-700",btnBorder: "border-emerald-400 text-emerald-500 hover:bg-emerald-50" },
  Meals:          { badge: "bg-orange-100 text-orange-700",  cardBg: "linear-gradient(135deg, rgba(200,80,0,0.09) 0%, rgba(255,225,200,0.14) 100%)",  labelColor: "text-orange-700", btnBorder: "border-orange-400 text-orange-500 hover:bg-orange-50" },
  Equipment:      { badge: "bg-slate-100 text-slate-700",    cardBg: "linear-gradient(135deg, rgba(60,60,90,0.09) 0%, rgba(220,220,240,0.14) 100%)",  labelColor: "text-slate-600",  btnBorder: "border-slate-400 text-slate-500 hover:bg-slate-50" },
  Software:       { badge: "bg-violet-100 text-violet-700",  cardBg: "linear-gradient(135deg, rgba(100,40,200,0.09) 0%, rgba(230,210,255,0.14) 100%)",labelColor: "text-violet-700", btnBorder: "border-violet-400 text-violet-500 hover:bg-violet-50" },
  Other:          { badge: "bg-gray-100 text-gray-600",      cardBg: "linear-gradient(135deg, rgba(100,100,100,0.09) 0%, rgba(230,230,230,0.14) 100%)",labelColor: "text-gray-500",  btnBorder: "border-gray-400 text-gray-500 hover:bg-gray-50" },
};

const inp = "w-full border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white";

export default function ExpensesClient({ initialExpenses }: { initialExpenses: Expense[] }) {
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");
  const [form, setForm] = useState({ ...BLANK });
  const [fieldErrors, setFieldErrors] = useState<{ amount?: string }>({});
  const [saveError, setSaveError] = useState("");

  async function fetchExpenses() {
    const { data } = await fetchExpensesAction();
    setExpenses((data ?? []) as Expense[]);
  }

  function startEdit(exp: Expense) {
    setEditingId(exp.id);
    setForm({ date: exp.date, category: exp.category, description: exp.description, vendor: exp.vendor ?? "", amount: String(exp.amount), notes: exp.notes ?? "" });
    setShowForm(true);
  }

  function openAddForm(category: string) {
    setEditingId(null);
    setForm({ ...BLANK, category });
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...BLANK });
    setFieldErrors({});
    setSaveError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError("");
    const errors: { amount?: string } = {};
    if (!form.amount || parseFloat(form.amount) <= 0) errors.amount = "Enter an amount greater than $0.";
    if (Object.keys(errors).length > 0) { setFieldErrors(errors); return; }
    setFieldErrors({});
    setSaving(true);
    const payload = { date: form.date, category: form.category, description: form.description || "", vendor: form.vendor || null, amount: parseFloat(form.amount), notes: form.notes || null };
    const { error } = editingId
      ? await updateExpense(editingId, payload)
      : await createExpense(payload as Omit<Expense, "id" | "created_at">);
    setSaving(false);
    if (error) { setSaveError(`Failed to save: ${error}`); return; }
    cancelForm();
    await fetchExpenses();
  }

  async function handleDelete(id: string) {
    await deleteExpense(id);
    setConfirmDeleteId(null);
    await fetchExpenses();
  }

  function exportToExcel() {
    const now = new Date();
    const rows = expenses.map((e) => ({
      Date: e.date,
      Category: e.category,
      Description: e.description,
      Vendor: e.vendor ?? "",
      Amount: e.amount,
      Notes: e.notes ?? "",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    XLSX.writeFile(wb, `expenses-${now.getFullYear()}.xlsx`);
  }

  const filtered = useMemo(() => expenses.filter((e) => {
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (filterDateFrom && e.date < filterDateFrom) return false;
    if (filterDateTo && e.date > filterDateTo) return false;
    if (searchText) {
      const q = searchText.toLowerCase();
      return e.description.toLowerCase().includes(q) || (e.vendor ?? "").toLowerCase().includes(q) || e.category.toLowerCase().includes(q);
    }
    return true;
  }), [expenses, searchText, filterCategory, filterDateFrom, filterDateTo]);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const monthName = now.toLocaleString("en-US", { month: "long" });

  const ytdTotal = expenses.reduce((s, e) => new Date(e.date + "T00:00:00").getFullYear() === currentYear ? s + e.amount : s, 0);
  const monthTotal = expenses.reduce((s, e) => { const d = new Date(e.date + "T00:00:00"); return d.getFullYear() === currentYear && d.getMonth() === currentMonth ? s + e.amount : s; }, 0);

  const byCatMonth = expenses.reduce<Record<string, number>>((acc, e) => {
    const d = new Date(e.date + "T00:00:00");
    if (d.getFullYear() === currentYear && d.getMonth() === currentMonth) acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});
  const byCatYear = expenses.reduce<Record<string, number>>((acc, e) => {
    if (new Date(e.date + "T00:00:00").getFullYear() === currentYear) acc[e.category] = (acc[e.category] ?? 0) + e.amount;
    return acc;
  }, {});

  const vendorSuggestions = useMemo(() => [...new Set(expenses.map((e) => e.vendor).filter((v): v is string => !!v))].sort(), [expenses]);
  const hasFilters = searchText || filterCategory !== "all" || filterDateFrom || filterDateTo;

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Business Expenses</h1>
          <p className="text-slate-500 text-sm mt-0.5">Track and tally for tax season</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportToExcel} className="px-4 py-2 bg-white/60 border border-white/80 text-slate-700 rounded-lg text-sm font-medium hover:bg-white/80 transition-colors">
            Export XLSX
          </button>
          <button onClick={() => { setEditingId(null); setForm({ ...BLANK }); setShowForm(true); }} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors">
            + Add Expense
          </button>
        </div>
      </div>

      {/* YTD / Month totals */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="glass-card p-5">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Total — {monthName} {currentYear}</div>
          <div className="text-2xl font-bold text-slate-800">{formatCurrency(monthTotal)}</div>
        </div>
        <div className="glass-card p-5">
          <div className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-1">Total — Year {currentYear}</div>
          <div className="text-2xl font-bold text-slate-800">{formatCurrency(ytdTotal)}</div>
        </div>
      </div>

      {/* Category cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
        {EXPENSE_CATEGORIES.map((cat) => {
          const cs = CAT_COLORS[cat] ?? CAT_COLORS.Other;
          return (
            <div key={cat} className="glass-card p-4 flex flex-col" style={{ background: cs.cardBg, border: `1px solid rgba(0,0,0,0.08)` }}>
              <div className={`text-xs font-bold ${cs.labelColor} mb-0.5`}>{cat}</div>
              <div className="text-sm font-semibold text-slate-700">{formatCurrency(byCatMonth[cat] ?? 0)}<span className="text-xs font-normal text-slate-400 ml-1">this month</span></div>
              <div className="text-sm font-semibold text-slate-700 mt-1">{formatCurrency(byCatYear[cat] ?? 0)}<span className="text-xs font-normal text-slate-400 ml-1">YTD</span></div>
              <button onClick={() => openAddForm(cat)} className={`mt-3 w-8 h-8 flex items-center justify-center rounded-lg border-2 text-xl font-light transition-colors self-end ${cs.btnBorder}`}>+</button>
            </div>
          );
        })}
      </div>

      {/* Search & filters */}
      <div className="glass-card p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative sm:col-span-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none">🔍</span>
            <input type="text" value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="Search…" className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-lg text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
          <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <span className="text-slate-400 text-sm">–</span>
            <input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>
        </div>
        {hasFilters && (
          <div className="flex justify-end mt-2">
            <button onClick={() => { setSearchText(""); setFilterCategory("all"); setFilterDateFrom(""); setFilterDateTo(""); }} className="text-xs text-indigo-500 hover:underline">Clear filters</button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50">
          <span className="text-sm font-medium text-slate-600">{filtered.length} expense{filtered.length !== 1 ? "s" : ""}</span>
          <span className="font-semibold text-slate-800 text-sm">Total: {formatCurrency(filtered.reduce((s, e) => s + e.amount, 0))}</span>
        </div>
        <div className="overflow-y-auto max-h-[calc(100dvh-480px)] scrollbar-gold">
          {filtered.length === 0 ? (
            <div className="px-5 py-10 text-center text-slate-400 text-sm">{hasFilters ? "No expenses match your filters." : "No expenses yet. Add one above."}</div>
          ) : (
            <>
              {/* Mobile */}
              <div className="md:hidden divide-y divide-slate-100">
                {filtered.map((exp) => {
                  const cs = CAT_COLORS[exp.category] ?? CAT_COLORS.Other;
                  return (
                    <div key={exp.id} className="px-4 py-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cs.badge}`}>{exp.category}</span>
                        <span className="font-semibold text-slate-800 text-sm flex-shrink-0">{formatCurrency(exp.amount)}</span>
                      </div>
                      {exp.vendor && <div className="text-sm font-semibold text-slate-700 mt-1">{exp.vendor}</div>}
                      <div className="text-xs text-slate-400 mt-0.5">{formatDate(exp.date)}</div>
                      {exp.description && <div className="text-xs text-slate-500 mt-0.5">{exp.description}</div>}
                      <div className="flex justify-end gap-4 mt-2">
                        <button onClick={() => startEdit(exp)} className="text-indigo-600 hover:text-indigo-700 text-xs font-medium">Edit</button>
                        <button onClick={() => setConfirmDeleteId(exp.id)} className="text-red-400 hover:text-red-600 text-xs font-medium">Delete</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Desktop */}
              <table className="hidden md:table w-full text-sm">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-slate-100 text-slate-500 text-xs uppercase tracking-wide">
                    <th className="text-left px-4 py-3">Date</th>
                    <th className="text-left px-4 py-3">Category</th>
                    <th className="text-left px-4 py-3">Description</th>
                    <th className="text-left px-4 py-3">Vendor</th>
                    <th className="text-right px-4 py-3">Amount</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((exp) => {
                    const cs = CAT_COLORS[exp.category] ?? CAT_COLORS.Other;
                    return (
                      <tr key={exp.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-500">{formatDate(exp.date)}</td>
                        <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cs.badge}`}>{exp.category}</span></td>
                        <td className="px-4 py-3 text-slate-800">{exp.description}</td>
                        <td className="px-4 py-3 text-slate-500">{exp.vendor ?? "—"}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(exp.amount)}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button onClick={() => startEdit(exp)} className="text-indigo-600 hover:text-indigo-700 text-xs mr-3">Edit</button>
                          <button onClick={() => setConfirmDeleteId(exp.id)} className="text-red-400 hover:text-red-600 text-xs">Delete</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8" onClick={(e) => { if (e.target === e.currentTarget) cancelForm(); }}>
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-800">{editingId ? "Edit Expense" : "New Expense"}</h2>
              <button onClick={cancelForm} className="text-slate-400 hover:text-slate-600 text-2xl w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200 transition-colors">×</button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <datalist id="dl-vendors">{vendorSuggestions.map((v) => <option key={v} value={v} />)}</datalist>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium mb-1 block text-slate-600">Date</label>
                  <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className={inp} />
                </div>
                <div>
                  <label className={`text-xs font-medium mb-1 block ${fieldErrors.amount ? "text-red-500" : "text-slate-600"}`}>Amount *</label>
                  <input type="number" min={0} step={0.01} placeholder="0.00" value={form.amount} onChange={(e) => { setForm({ ...form, amount: e.target.value }); setFieldErrors((f) => ({ ...f, amount: undefined })); }} className={`${inp} ${fieldErrors.amount ? "border-red-400 ring-2 ring-red-200" : ""}`} />
                  {fieldErrors.amount && <p className="text-xs text-red-500 mt-1">{fieldErrors.amount}</p>}
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Category *</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inp}>
                    {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600 mb-1 block">Vendor</label>
                  <input type="text" placeholder="Vendor name" value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} list="dl-vendors" className={inp} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Description</label>
                <input type="text" placeholder="Brief description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inp} />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600 mb-1 block">Notes</label>
                <input type="text" placeholder="Optional notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={inp} />
              </div>
              {saveError && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{saveError}</p>}
              <div className="flex gap-3">
                <button type="submit" disabled={saving} className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-white font-semibold px-5 py-2 rounded-lg text-sm">
                  {saving ? "Saving…" : editingId ? "Save Changes" : "Add Expense"}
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
            <h2 className="text-base font-semibold text-slate-800 mb-2">Delete Expense?</h2>
            <p className="text-sm text-slate-500 mb-6">This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancel</button>
              <button onClick={() => handleDelete(confirmDeleteId)} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
