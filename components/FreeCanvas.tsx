"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { CanvasObject, CanvasThread } from "@/lib/supabase";

const CANVAS_W = 4000;
const CANVAS_H = 3000;

const DEFAULT_SIZES: Record<string, { w: number; h: number }> = {
  card:  { w: 230, h: 150 },
  note:  { w: 210, h: 170 },
  list:  { w: 220, h: 190 },
  photo: { w: 210, h: 210 },
};

const NOTE_COLORS = ["#FFF9C4", "#C8E6C9", "#BBDEFB", "#F8BBD9", "#FFE0B2", "#E1BEE7"];
const CARD_COLORS = ["#1a2035", "#2d4a3e", "#3a2d4a", "#1a3a4a", "#4a2d1a"];
const STATUS_OPTS = ["Idea", "In Progress", "On Hold", "Done"];

type ListItem = { text: string; done: boolean };

type DragState = {
  id: string;
  startX: number;
  startY: number;
  startObjX: number;
  startObjY: number;
};

interface Props {
  canvasType: "projects" | "ideas";
  supabaseUrl: string;
}

export default function FreeCanvas({ canvasType, supabaseUrl }: Props) {
  const [objects, setObjects] = useState<CanvasObject[]>([]);
  const [threads, setThreads] = useState<CanvasThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectMode, setConnectMode] = useState(false);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [addModal, setAddModal] = useState<"card" | "note" | "list" | "photo" | null>(null);
  const [editObj, setEditObj] = useState<CanvasObject | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmThreadId, setConfirmThreadId] = useState<string | null>(null);
  const dragging = useRef<DragState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const objectRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [, forceUpdate] = useState(0);

  const [loadError, setLoadError] = useState("");

  async function load() {
    const [objRes, thrRes] = await Promise.all([
      supabase.from("canvas_objects").select("*").eq("canvas", canvasType).order("created_at"),
      supabase.from("canvas_threads").select("*").eq("canvas", canvasType),
    ]);
    if (objRes.error || thrRes.error) {
      setLoadError("Failed to load canvas. Please try refreshing.");
    } else {
      setLoadError("");
    }
    setObjects((objRes.data ?? []) as CanvasObject[]);
    setThreads((thrRes.data ?? []) as CanvasThread[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, [canvasType]);

  // ─── Drag ──────────────────────────────────────────────────────────────────
  function onPointerDown(e: React.PointerEvent, id: string) {
    if (connectMode) return;
    if ((e.target as HTMLElement).closest("[data-no-drag]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const obj = objects.find((o) => o.id === id)!;
    dragging.current = { id, startX: e.clientX, startY: e.clientY, startObjX: obj.position_x, startObjY: obj.position_y };
    document.body.classList.add("canvas-dragging");
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!dragging.current) return;
    const dx = e.clientX - dragging.current.startX;
    const dy = e.clientY - dragging.current.startY;
    const newX = Math.max(0, Math.min(CANVAS_W - 50, dragging.current.startObjX + dx));
    const newY = Math.max(0, Math.min(CANVAS_H - 50, dragging.current.startObjY + dy));
    setObjects((prev) =>
      prev.map((o) => o.id === dragging.current!.id ? { ...o, position_x: newX, position_y: newY } : o)
    );
  }

  async function onPointerUp(e: React.PointerEvent) {
    if (!dragging.current) return;
    const { id } = dragging.current;
    dragging.current = null;
    document.body.classList.remove("canvas-dragging");
    const obj = objects.find((o) => o.id === id);
    if (obj) await supabase.from("canvas_objects").update({ position_x: obj.position_x, position_y: obj.position_y }).eq("id", id);
    forceUpdate((n) => n + 1); // re-render SVG lines
  }

  // ─── Connect mode ─────────────────────────────────────────────────────────
  async function handleObjectClick(id: string) {
    if (!connectMode) return;
    if (!connectFrom) {
      setConnectFrom(id);
      return;
    }
    if (connectFrom === id) { setConnectFrom(null); return; }
    // Check no duplicate
    const exists = threads.find(
      (t) => (t.from_object_id === connectFrom && t.to_object_id === id) ||
             (t.from_object_id === id && t.to_object_id === connectFrom)
    );
    if (!exists) {
      const { data } = await supabase.from("canvas_threads").insert({
        canvas: canvasType, from_object_id: connectFrom, to_object_id: id, label: null,
      }).select().single();
      if (data) setThreads((prev) => [...prev, data as CanvasThread]);
    }
    setConnectFrom(null);
    setConnectMode(false);
  }

  async function deleteThread(id: string) {
    await supabase.from("canvas_threads").delete().eq("id", id);
    setThreads((prev) => prev.filter((t) => t.id !== id));
    setConfirmThreadId(null);
  }

  // ─── Object CRUD ──────────────────────────────────────────────────────────
  async function addObject(type: "card" | "note" | "list" | "photo", data: Partial<CanvasObject>, file?: File) {
    const scroll = containerRef.current;
    const spawnX = scroll ? scroll.scrollLeft + 100 : 100;
    const spawnY = scroll ? scroll.scrollTop + 80 : 80;
    const sz = DEFAULT_SIZES[type];

    let storage_path: string | null = null;
    if (type === "photo" && file) {
      const ext = file.name.split(".").pop();
      const path = `canvas-images/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("canvas-images").upload(path, file);
      if (!error) storage_path = path;
    }

    const payload: Partial<CanvasObject> = {
      canvas: canvasType,
      type,
      position_x: spawnX,
      position_y: spawnY,
      width: sz.w,
      height: sz.h,
      storage_path,
      ...data,
    };

    const { data: row } = await supabase.from("canvas_objects").insert(payload).select().single();
    if (row) setObjects((prev) => [...prev, row as CanvasObject]);
    setAddModal(null);
  }

  async function updateObject(id: string, patch: Partial<CanvasObject>) {
    await supabase.from("canvas_objects").update(patch).eq("id", id);
    setObjects((prev) => prev.map((o) => o.id === id ? { ...o, ...patch } : o));
    setEditObj(null);
  }

  async function deleteObject(id: string) {
    await supabase.from("canvas_threads").delete().or(`from_object_id.eq.${id},to_object_id.eq.${id}`);
    await supabase.from("canvas_objects").delete().eq("id", id);
    setObjects((prev) => prev.filter((o) => o.id !== id));
    setThreads((prev) => prev.filter((t) => t.from_object_id !== id && t.to_object_id !== id));
    setConfirmDeleteId(null);
  }

  // ─── SVG thread lines ────────────────────────────────────────────────────
  function getCenter(id: string): { x: number; y: number } | null {
    const obj = objects.find((o) => o.id === id);
    if (!obj) return null;
    return { x: obj.position_x + obj.width / 2, y: obj.position_y + obj.height / 2 };
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  if (loading) return <div className="py-20 text-center text-slate-400">Loading canvas…</div>;

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h1 className="text-2xl font-bold text-slate-800 mr-2">{canvasType === "projects" ? "Projects" : "Ideas"}</h1>
        <button onClick={() => setAddModal("card")} className="px-3 py-1.5 bg-[#1a2035] text-white rounded-lg text-xs font-semibold hover:bg-[#252d4a] transition-colors">+ Card</button>
        <button onClick={() => setAddModal("note")} className="px-3 py-1.5 bg-[#FFF9C4] text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold hover:bg-yellow-100 transition-colors">+ Note</button>
        <button onClick={() => setAddModal("list")} className="px-3 py-1.5 bg-white/70 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-white transition-colors">+ List</button>
        <button onClick={() => setAddModal("photo")} className="px-3 py-1.5 bg-white/70 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold hover:bg-white transition-colors">+ Photo</button>
        <button
          onClick={() => { setConnectMode((m) => !m); setConnectFrom(null); }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            connectMode
              ? "bg-[#c9933a] text-white border-[#c9933a]"
              : "bg-white/70 border-slate-200 text-slate-700 hover:bg-white"
          }`}
        >
          {connectMode ? (connectFrom ? "Click another object…" : "Click an object…") : "Connect"}
        </button>
        {connectMode && (
          <button onClick={() => { setConnectMode(false); setConnectFrom(null); }} className="text-xs text-slate-400 hover:text-slate-600 px-2">Cancel</button>
        )}
      </div>

      {/* Canvas scroll container */}
      <div
        ref={containerRef}
        className="relative overflow-auto rounded-2xl border border-slate-200 bg-slate-50/60 scrollbar-gold"
        style={{ height: "calc(100dvh - 240px)" }}
      >
        {/* Dot grid background */}
        <div
          style={{
            position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none",
            backgroundImage: "radial-gradient(circle, #cbd5e1 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* SVG thread overlay */}
        <svg
          style={{ position: "absolute", top: 0, left: 0, width: CANVAS_W, height: CANVAS_H, zIndex: 1, pointerEvents: "none", overflow: "visible" }}
        >
          {threads.map((t) => {
            const a = getCenter(t.from_object_id);
            const b = getCenter(t.to_object_id);
            if (!a || !b) return null;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            return (
              <g key={t.id}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#c9933a" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.7} />
                {/* Invisible wider line for click target */}
                <line
                  x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  stroke="transparent" strokeWidth={12}
                  style={{ cursor: "pointer", pointerEvents: "stroke" }}
                  onClick={() => setConfirmThreadId(t.id)}
                />
                {t.label && (
                  <text x={mx} y={my - 6} textAnchor="middle" fontSize={10} fill="#c9933a" fontWeight="500">
                    {t.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Objects layer */}
        <div style={{ position: "relative", width: CANVAS_W, height: CANVAS_H, zIndex: 2 }}>
          {objects.map((obj) => (
            <CanvasObjectCard
              key={obj.id}
              obj={obj}
              isConnectFrom={connectFrom === obj.id}
              isConnectTarget={connectMode}
              objectRef={(el) => { objectRefs.current[obj.id] = el; }}
              supabaseUrl={supabaseUrl}
              onPointerDown={(e) => onPointerDown(e, obj.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onClick={() => handleObjectClick(obj.id)}
              onEdit={() => setEditObj(obj)}
              onDelete={() => setConfirmDeleteId(obj.id)}
              onUpdateInline={(patch) => updateObject(obj.id, patch)}
            />
          ))}
        </div>
      </div>

      {/* Add modals */}
      {addModal && (
        <AddObjectModal
          type={addModal}
          onClose={() => setAddModal(null)}
          onAdd={(data, file) => addObject(addModal, data, file)}
        />
      )}

      {/* Edit modal */}
      {editObj && (
        <EditObjectModal
          obj={editObj}
          onClose={() => setEditObj(null)}
          onSave={(patch) => updateObject(editObj.id, patch)}
        />
      )}

      {/* Delete object confirm */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-base font-semibold text-slate-800 mb-2">Delete this item?</h2>
            <p className="text-sm text-slate-500 mb-6">Connected threads will also be removed. This cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
              <button onClick={() => deleteObject(confirmDeleteId)} className="px-4 py-2 text-sm bg-red-500 text-white font-semibold rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete thread confirm */}
      {confirmThreadId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-base font-semibold text-slate-800 mb-2">Remove this connection?</h2>
            <div className="flex justify-end gap-3 mt-4">
              <button onClick={() => setConfirmThreadId(null)} className="px-4 py-2 text-sm text-slate-600">Cancel</button>
              <button onClick={() => deleteThread(confirmThreadId)} className="px-4 py-2 text-sm bg-red-500 text-white font-semibold rounded-lg">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Canvas Object Card ────────────────────────────────────────────────────────

interface CardProps {
  obj: CanvasObject;
  isConnectFrom: boolean;
  isConnectTarget: boolean;
  objectRef: (el: HTMLDivElement | null) => void;
  supabaseUrl: string;
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onUpdateInline: (patch: Partial<CanvasObject>) => void;
}

function CanvasObjectCard({ obj, isConnectFrom, isConnectTarget, objectRef, supabaseUrl, onPointerDown, onPointerMove, onPointerUp, onClick, onEdit, onDelete, onUpdateInline }: CardProps) {
  const style: React.CSSProperties = {
    position: "absolute",
    left: obj.position_x,
    top: obj.position_y,
    width: obj.width,
    touchAction: "none",
  };

  const ring = isConnectFrom ? "ring-2 ring-[#c9933a] ring-offset-1" : isConnectTarget ? "hover:ring-2 hover:ring-[#c9933a]/50" : "";

  if (obj.type === "photo") {
    let imgSrc = "";
    if (obj.storage_path && supabaseUrl) {
      imgSrc = `${supabaseUrl}/storage/v1/object/public/${obj.storage_path}`;
    }
    return (
      <div
        ref={objectRef}
        style={{ ...style, height: obj.height }}
        className={`canvas-obj rounded-xl overflow-hidden shadow-md border border-white/50 group ${ring}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onClick={onClick}
      >
        {imgSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imgSrc} alt={obj.title ?? "photo"} className="w-full h-full object-cover" draggable={false} />
        ) : (
          <div className="w-full h-full bg-slate-200 flex items-center justify-center text-slate-400 text-sm">No image</div>
        )}
        {obj.title && (
          <div className="absolute bottom-0 left-0 right-0 bg-black/40 px-2 py-1 text-white text-xs">{obj.title}</div>
        )}
        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" data-no-drag>
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="w-6 h-6 bg-white/80 rounded-full text-slate-600 text-xs flex items-center justify-center hover:bg-white">✎</button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-6 h-6 bg-white/80 rounded-full text-red-500 text-xs flex items-center justify-center hover:bg-white">×</button>
        </div>
      </div>
    );
  }

  if (obj.type === "note") {
    return (
      <div
        ref={objectRef}
        style={{ ...style, background: obj.color ?? "#FFF9C4", minHeight: obj.height }}
        className={`canvas-obj rounded-xl shadow-md border border-black/5 p-3 group ${ring}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onClick={onClick}
      >
        <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap break-words">{obj.body}</div>
        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" data-no-drag>
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="w-6 h-6 bg-black/10 rounded-full text-slate-700 text-xs flex items-center justify-center hover:bg-black/20">✎</button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-6 h-6 bg-black/10 rounded-full text-red-600 text-xs flex items-center justify-center hover:bg-black/20">×</button>
        </div>
      </div>
    );
  }

  if (obj.type === "list") {
    const listItems: ListItem[] = obj.list_items ?? [];
    return (
      <div
        ref={objectRef}
        style={{ ...style, background: obj.color ?? "#FFFFFF", minHeight: obj.height, border: "1px solid rgba(0,0,0,0.08)" }}
        className={`canvas-obj rounded-xl shadow-md p-3 group ${ring}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onClick={onClick}
      >
        {obj.title && <div className="text-xs font-semibold text-slate-700 mb-2">{obj.title}</div>}
        <div className="space-y-1" data-no-drag>
          {listItems.map((item, i) => (
            <div key={i} className="flex items-start gap-1.5 group/item">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const updated = listItems.map((it, idx) => idx === i ? { ...it, done: !it.done } : it);
                  onUpdateInline({ list_items: updated });
                }}
                className={`flex-shrink-0 w-3.5 h-3.5 mt-0.5 rounded border transition-colors ${item.done ? "bg-[#1a2035] border-[#1a2035]" : "border-slate-300"}`}
              >
                {item.done && <svg viewBox="0 0 12 12" fill="none" className="w-full h-full p-0.5"><polyline points="2,6 5,9 10,3" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
              <span className={`text-xs ${item.done ? "line-through text-slate-400" : "text-slate-700"} flex-1`}>{item.text}</span>
              <button
                onClick={(e) => { e.stopPropagation(); const updated = listItems.filter((_, idx) => idx !== i); onUpdateInline({ list_items: updated }); }}
                className="text-slate-300 hover:text-red-400 text-xs opacity-0 group-hover/item:opacity-100 transition-opacity"
              >×</button>
            </div>
          ))}
          <AddListItemInline onAdd={(text) => onUpdateInline({ list_items: [...listItems, { text, done: false }] })} />
        </div>
        <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" data-no-drag>
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="w-6 h-6 bg-slate-100 rounded-full text-slate-600 text-xs flex items-center justify-center hover:bg-slate-200">✎</button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-6 h-6 bg-slate-100 rounded-full text-red-500 text-xs flex items-center justify-center hover:bg-red-50">×</button>
        </div>
      </div>
    );
  }

  // type === "card"
  return (
    <div
      ref={objectRef}
      style={{ ...style, background: `linear-gradient(135deg, ${obj.color ?? "#1a2035"} 0%, ${(obj.color ?? "#1a2035")}dd 100%)`, minHeight: obj.height }}
      className={`canvas-obj rounded-xl shadow-md p-4 group ${ring}`}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
      onClick={onClick}
    >
      <div className="text-white/50 text-[10px] font-medium uppercase tracking-wide mb-1">{obj.body?.split("|")[1]?.trim() ?? "Project"}</div>
      <div className="text-white font-semibold text-sm leading-snug mb-2">{obj.title}</div>
      {obj.body?.split("|")[0]?.trim() && (
        <div className="text-white/70 text-xs leading-relaxed">{obj.body.split("|")[0].trim()}</div>
      )}
      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" data-no-drag>
        <button onClick={(e) => { e.stopPropagation(); onEdit(); }} className="w-6 h-6 bg-white/20 rounded-full text-white text-xs flex items-center justify-center hover:bg-white/30">✎</button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="w-6 h-6 bg-white/20 rounded-full text-red-200 text-xs flex items-center justify-center hover:bg-white/30">×</button>
      </div>
    </div>
  );
}

function AddListItemInline({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onAdd(text.trim()); setText(""); } }} className="flex gap-1 mt-1" data-no-drag>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="+ add item" onClick={(e) => e.stopPropagation()} className="flex-1 text-xs text-slate-600 bg-transparent border-b border-slate-200 focus:outline-none focus:border-[#c9933a] placeholder-slate-300" />
    </form>
  );
}

// ─── Add Modal ─────────────────────────────────────────────────────────────────

interface AddModalProps {
  type: "card" | "note" | "list" | "photo";
  onClose: () => void;
  onAdd: (data: Partial<CanvasObject>, file?: File) => void;
}

function AddObjectModal({ type, onClose, onAdd }: AddModalProps) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState(STATUS_OPTS[0]);
  const [color, setColor] = useState(type === "note" ? NOTE_COLORS[0] : CARD_COLORS[0]);
  const [listText, setListText] = useState("");
  const [listItems, setListItems] = useState<ListItem[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  function handleFile(f: File) {
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }

  function addListItem() {
    if (!listText.trim()) return;
    setListItems((prev) => [...prev, { text: listText.trim(), done: false }]);
    setListText("");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (type === "card") onAdd({ title, body: `${body} | ${status}`, color });
    else if (type === "note") onAdd({ body, color });
    else if (type === "list") onAdd({ title, list_items: listItems, color: "#FFFFFF" });
    else if (type === "photo") onAdd({ title, storage_path: null }, file ?? undefined);
  }

  const typeLabels: Record<string, string> = { card: "Project / Idea Card", note: "Sticky Note", list: "List Sticker", photo: "Photo Tile" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md bg-[#f0f1f2] rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-800">Add {typeLabels[type]}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200">×</button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          {type === "card" && (
            <>
              <input required placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a]" />
              <textarea placeholder="Description (optional)" value={body} onChange={(e) => setBody(e.target.value)} rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a] resize-none" />
              <div className="flex gap-2 flex-wrap">
                {STATUS_OPTS.map((s) => <button key={s} type="button" onClick={() => setStatus(s)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${status === s ? "bg-[#1a2035] text-white border-[#1a2035]" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{s}</button>)}
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-2">Card color</div>
                <div className="flex gap-2">{CARD_COLORS.map((c) => <button key={c} type="button" onClick={() => setColor(c)} className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? "border-[#c9933a] scale-125" : "border-transparent"}`} style={{ background: c }} />)}</div>
              </div>
            </>
          )}
          {type === "note" && (
            <>
              <textarea required placeholder="Note text…" value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a] resize-none" />
              <div>
                <div className="text-xs text-slate-500 mb-2">Color</div>
                <div className="flex gap-2">{NOTE_COLORS.map((c) => <button key={c} type="button" onClick={() => setColor(c)} className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? "border-[#c9933a] scale-125" : "border-transparent"}`} style={{ background: c }} />)}</div>
              </div>
            </>
          )}
          {type === "list" && (
            <>
              <input placeholder="List title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a]" />
              <div className="space-y-1">
                {listItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                    <span className="w-2 h-2 rounded-full bg-slate-300 flex-shrink-0" />
                    <span className="flex-1">{item.text}</span>
                    <button type="button" onClick={() => setListItems((prev) => prev.filter((_, idx) => idx !== i))} className="text-slate-400 hover:text-red-400">×</button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input placeholder="Add item…" value={listText} onChange={(e) => setListText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addListItem(); }}} className="flex-1 border border-slate-200 rounded-lg px-3 py-1.5 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a]" />
                  <button type="button" onClick={addListItem} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm">+</button>
                </div>
              </div>
            </>
          )}
          {type === "photo" && (
            <>
              <label className="block w-full border-2 border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-[#c9933a] transition-colors">
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="preview" className="max-h-40 mx-auto rounded-lg object-contain" />
                ) : (
                  <div className="text-slate-400 text-sm">Click to select image</div>
                )}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
              </label>
              <input placeholder="Caption (optional)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a]" />
            </>
          )}
          <div className="flex gap-3">
            <button type="submit" className="bg-[#1a2035] hover:bg-[#252d4a] text-white font-semibold px-5 py-2 rounded-lg text-sm">Add to Canvas</button>
            <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-700 text-sm px-3 py-2">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Edit Modal ────────────────────────────────────────────────────────────────

interface EditModalProps {
  obj: CanvasObject;
  onClose: () => void;
  onSave: (patch: Partial<CanvasObject>) => void;
}

function EditObjectModal({ obj, onClose, onSave }: EditModalProps) {
  const [title, setTitle] = useState(obj.title ?? "");
  const [body, setBody] = useState(obj.type === "card" ? (obj.body?.split("|")[0]?.trim() ?? "") : (obj.body ?? ""));
  const [status, setStatus] = useState(obj.type === "card" ? (obj.body?.split("|")[1]?.trim() ?? STATUS_OPTS[0]) : STATUS_OPTS[0]);
  const [color, setColor] = useState(obj.color ?? (obj.type === "note" ? NOTE_COLORS[0] : CARD_COLORS[0]));

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (obj.type === "card") onSave({ title, body: `${body} | ${status}`, color });
    else if (obj.type === "note") onSave({ body, color });
    else if (obj.type === "list") onSave({ title });
    else onSave({ title });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-md bg-[#f0f1f2] rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-800">Edit</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200">×</button>
        </div>
        <form onSubmit={save} className="p-6 space-y-4">
          {(obj.type === "card" || obj.type === "list" || obj.type === "photo") && (
            <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a]" />
          )}
          {obj.type === "card" && (
            <>
              <textarea placeholder="Description" value={body} onChange={(e) => setBody(e.target.value)} rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a] resize-none" />
              <div className="flex gap-2 flex-wrap">
                {STATUS_OPTS.map((s) => <button key={s} type="button" onClick={() => setStatus(s)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${status === s ? "bg-[#1a2035] text-white border-[#1a2035]" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{s}</button>)}
              </div>
              <div className="flex gap-2">{CARD_COLORS.map((c) => <button key={c} type="button" onClick={() => setColor(c)} className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? "border-[#c9933a] scale-125" : "border-transparent"}`} style={{ background: c }} />)}</div>
            </>
          )}
          {obj.type === "note" && (
            <>
              <textarea placeholder="Note text" value={body} onChange={(e) => setBody(e.target.value)} rows={4} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#c9933a] resize-none" />
              <div className="flex gap-2">{NOTE_COLORS.map((c) => <button key={c} type="button" onClick={() => setColor(c)} className={`w-6 h-6 rounded-full border-2 transition-all ${color === c ? "border-[#c9933a] scale-125" : "border-transparent"}`} style={{ background: c }} />)}</div>
            </>
          )}
          <div className="flex gap-3">
            <button type="submit" className="bg-[#1a2035] hover:bg-[#252d4a] text-white font-semibold px-5 py-2 rounded-lg text-sm">Save</button>
            <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-700 text-sm px-3 py-2">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
