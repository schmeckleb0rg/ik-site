"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { TodoList, TodoItem } from "@/lib/supabase";
import { formatDate } from "@/lib/format";

const LIST_COLORS = ["#6366F1", "#10B981", "#8B5CF6", "#F59E0B", "#3B82F6", "#EF4444"];

export default function TodosPage() {
  const [lists, setLists] = useState<TodoList[]>([]);
  const [items, setItems] = useState<Record<string, TodoItem[]>>({});
  const [newListName, setNewListName] = useState("");
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingListName, setEditingListName] = useState("");
  const [newItemText, setNewItemText] = useState<Record<string, string>>({});
  const [confirmDeleteListId, setConfirmDeleteListId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  async function fetchAll() {
    const [listsRes, itemsRes] = await Promise.all([
      supabase.from("todo_lists").select("*").order("position"),
      supabase.from("todo_items").select("*").order("position"),
    ]);
    if (listsRes.error || itemsRes.error) {
      setFetchError("Failed to load to-do lists. Please try refreshing.");
    } else {
      setFetchError("");
    }
    const allLists = (listsRes.data ?? []) as TodoList[];
    const allItems = (itemsRes.data ?? []) as TodoItem[];
    setLists(allLists);
    const grouped: Record<string, TodoItem[]> = {};
    allLists.forEach((l) => { grouped[l.id] = allItems.filter((i) => i.list_id === l.id); });
    setItems(grouped);
    setLoading(false);
  }

  useEffect(() => { fetchAll(); }, []);

  async function addList() {
    if (!newListName.trim()) return;
    const color = LIST_COLORS[lists.length % LIST_COLORS.length];
    const { data } = await supabase.from("todo_lists").insert({ name: newListName.trim(), color, position: lists.length }).select().single();
    if (data) { setLists((prev) => [...prev, data as TodoList]); setItems((prev) => ({ ...prev, [data.id]: [] })); }
    setNewListName("");
  }

  async function renameList(id: string) {
    if (!editingListName.trim()) return;
    await supabase.from("todo_lists").update({ name: editingListName.trim() }).eq("id", id);
    setLists((prev) => prev.map((l) => l.id === id ? { ...l, name: editingListName.trim() } : l));
    setEditingListId(null);
  }

  async function deleteList(id: string) {
    await supabase.from("todo_items").delete().eq("list_id", id);
    await supabase.from("todo_lists").delete().eq("id", id);
    setLists((prev) => prev.filter((l) => l.id !== id));
    setItems((prev) => { const n = { ...prev }; delete n[id]; return n; });
    setConfirmDeleteListId(null);
  }

  async function addItem(listId: string) {
    const text = (newItemText[listId] ?? "").trim();
    if (!text) return;
    const position = (items[listId] ?? []).length;
    const { data } = await supabase.from("todo_items").insert({ list_id: listId, text, completed: false, position, due_date: null }).select().single();
    if (data) setItems((prev) => ({ ...prev, [listId]: [...(prev[listId] ?? []), data as TodoItem] }));
    setNewItemText((prev) => ({ ...prev, [listId]: "" }));
  }

  async function toggleItem(listId: string, item: TodoItem) {
    const updated = !item.completed;
    await supabase.from("todo_items").update({ completed: updated }).eq("id", item.id);
    setItems((prev) => ({
      ...prev,
      [listId]: prev[listId].map((i) => i.id === item.id ? { ...i, completed: updated } : i),
    }));
  }

  async function deleteItem(listId: string, itemId: string) {
    await supabase.from("todo_items").delete().eq("id", itemId);
    setItems((prev) => ({ ...prev, [listId]: prev[listId].filter((i) => i.id !== itemId) }));
  }

  if (loading) return <div className="py-20 text-center text-slate-400">Loading…</div>;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="text-2xl font-bold text-slate-800">To-Do Lists</h1>
        {/* Add list form */}
        <form
          onSubmit={(e) => { e.preventDefault(); addList(); }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="New list name…"
            className="border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-44"
          />
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors">
            + List
          </button>
        </form>
      </div>

      {fetchError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{fetchError}</div>
      )}

      {lists.length === 0 && !fetchError && (
        <div className="text-center py-20 text-slate-400">
          <p className="text-sm">No lists yet. Create your first list above.</p>
        </div>
      )}

      {/* Lists */}
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-gold">
        {lists.map((list) => {
          const listItems = items[list.id] ?? [];
          const done = listItems.filter((i) => i.completed).length;
          return (
            <div
              key={list.id}
              className="glass-card flex-shrink-0 w-72 flex flex-col"
              style={{ minHeight: 200 }}
            >
              {/* List header */}
              <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-white/30">
                {editingListId === list.id ? (
                  <form
                    onSubmit={(e) => { e.preventDefault(); renameList(list.id); }}
                    className="flex-1 flex gap-2 mr-2"
                  >
                    <input
                      autoFocus
                      value={editingListName}
                      onChange={(e) => setEditingListName(e.target.value)}
                      className="flex-1 text-sm font-semibold text-slate-800 bg-transparent border-b border-indigo-500 focus:outline-none"
                    />
                    <button type="submit" className="text-xs text-indigo-500">Save</button>
                    <button type="button" onClick={() => setEditingListId(null)} className="text-xs text-slate-400">×</button>
                  </form>
                ) : (
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: list.color }} />
                    <button
                      onClick={() => { setEditingListId(list.id); setEditingListName(list.name); }}
                      className="text-sm font-semibold text-slate-800 truncate hover:text-indigo-500 transition-colors text-left"
                    >
                      {list.name}
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-slate-400">{done}/{listItems.length}</span>
                  <button
                    onClick={() => setConfirmDeleteListId(list.id)}
                    className="text-slate-300 hover:text-red-400 text-lg leading-none transition-colors"
                    title="Delete list"
                  >
                    ×
                  </button>
                </div>
              </div>

              {/* Items */}
              <div className="flex-1 px-3 py-2 space-y-1 overflow-y-auto max-h-80 scrollbar-gold">
                {listItems.map((item) => {
                  const isOverdue = item.due_date && !item.completed && item.due_date < new Date().toISOString().split("T")[0];
                  return (
                    <div key={item.id} className="flex items-start gap-2 py-1.5 group">
                      <button
                        onClick={() => toggleItem(list.id, item)}
                        className={`flex-shrink-0 w-4 h-4 mt-0.5 rounded border transition-colors ${
                          item.completed
                            ? "bg-indigo-600 border-indigo-600"
                            : "border-slate-300 hover:border-indigo-400"
                        }`}
                      >
                        {item.completed && (
                          <svg viewBox="0 0 12 12" fill="none" className="w-full h-full p-0.5">
                            <polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </button>
                      <div className="flex-1 min-w-0">
                        <span className={`text-sm leading-snug ${item.completed ? "line-through text-slate-400" : "text-slate-800"}`}>
                          {item.text}
                        </span>
                        {item.due_date && (
                          <div className={`text-xs mt-0.5 ${isOverdue ? "text-red-500 font-medium" : "text-slate-400"}`}>
                            {isOverdue ? "⚠ " : ""}{formatDate(item.due_date)}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => deleteItem(list.id, item.id)}
                        className="text-slate-300 hover:text-red-400 text-sm opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Add item */}
              <form
                onSubmit={(e) => { e.preventDefault(); addItem(list.id); }}
                className="px-3 pb-3 pt-2 border-t border-white/20"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newItemText[list.id] ?? ""}
                    onChange={(e) => setNewItemText((prev) => ({ ...prev, [list.id]: e.target.value }))}
                    placeholder="Add item…"
                    className="flex-1 text-sm text-slate-700 bg-white/40 border border-white/60 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-slate-400"
                  />
                  <button type="submit" className="text-indigo-600 hover:text-indigo-500 text-xl leading-none font-light transition-colors flex-shrink-0 w-7 flex items-center justify-center">+</button>
                </div>
              </form>
            </div>
          );
        })}
      </div>

      {/* Delete list confirm */}
      {confirmDeleteListId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-base font-semibold text-slate-800 mb-2">Delete List?</h2>
            <p className="text-sm text-slate-500 mb-6">All items in this list will also be deleted. This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDeleteListId(null)} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancel</button>
              <button onClick={() => deleteList(confirmDeleteListId)} className="px-4 py-2 text-sm bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
