"use client";

import { useState } from "react";
import { slugify } from "@/lib/portfolio-validation";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface CategoryEditorProps {
  label: string;
  items: any[];
  onChange: (items: any[]) => void;
  extraFields?: { key: string; label: string }[];
}

const COLORS = [
  "#4B2E5E", "#C79A9A", "#5B7A3D", "#8FCDE0", "#A9784F",
  "#7d8a99", "#6f9b6a", "#e08a3c", "#7b6bc0", "#d4b73f",
  "#d1527e", "#b9762f", "#3fa7a0", "#9757c9", "#8a5a3c",
  "#c9933a", "#3b82f6", "#22c55e", "#ef4444", "#a855f7",
];

export default function CategoryEditor({ label, items, onChange, extraFields = [] }: CategoryEditorProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newDesc, setNewDesc] = useState("");
  const [newExtras, setNewExtras] = useState<Record<string, string>>({});

  function handleAdd() {
    if (!newName.trim()) return;
    const id = slugify(newName);
    if (items.some((i) => i.id === id)) return;
    const item: Record<string, string> = { id, name: newName.trim(), color: newColor, desc: newDesc.trim() };
    for (const f of extraFields) {
      item[f.key] = newExtras[f.key] || "";
    }
    onChange([...items, item]);
    setNewName("");
    setNewDesc("");
    setNewExtras({});
    setAdding(false);
  }

  function handleRemove(id: string) {
    onChange(items.filter((i) => i.id !== id));
  }

  function handleUpdate(id: string, field: string, value: string) {
    onChange(items.map((i) => (i.id === id ? { ...i, [field]: value } : i)));
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "8px 12px",
    fontSize: 14,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 6,
    color: "#fff",
    boxSizing: "border-box",
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <label style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{label}</label>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          style={{ fontSize: 13, color: "#c9933a", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
        >
          {adding ? "Cancel" : "+ Add"}
        </button>
      </div>

      {adding && (
        <div style={{ padding: 12, background: "rgba(255,255,255,0.04)", borderRadius: 8, marginBottom: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <input style={inputStyle} placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <input style={inputStyle} placeholder="Description" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
          {extraFields.map((f) => (
            <input key={f.key} style={inputStyle} placeholder={f.label} value={newExtras[f.key] || ""} onChange={(e) => setNewExtras({ ...newExtras, [f.key]: e.target.value })} />
          ))}
          <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNewColor(c)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: c,
                  border: newColor === c ? "2px solid #fff" : "2px solid transparent",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
          <button type="button" onClick={handleAdd} style={{ padding: "8px 16px", fontSize: 13, fontWeight: 600, background: "#c9933a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", alignSelf: "flex-start" }}>
            Add
          </button>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {items.map((item) => (
          <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: 6 }}>
            <div style={{ width: 16, height: 16, borderRadius: "50%", background: item.color, flexShrink: 0 }} />
            <input
              style={{ ...inputStyle, flex: 1 }}
              value={item.name}
              onChange={(e) => handleUpdate(item.id, "name", e.target.value)}
            />
            <button
              type="button"
              onClick={() => handleRemove(item.id)}
              style={{ fontSize: 18, color: "rgba(255,255,255,0.3)", background: "none", border: "none", cursor: "pointer", lineHeight: 1, padding: "0 4px" }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
