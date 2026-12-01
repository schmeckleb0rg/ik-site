"use client";

import { useState } from "react";
import type { ProfileInterest } from "@/lib/portfolio-types";

interface InterestListEditorProps {
  items: ProfileInterest[];
  onChange: (items: ProfileInterest[]) => void;
}

export default function InterestListEditor({ items, onChange }: InterestListEditorProps) {
  const [newName, setNewName] = useState("");

  function handleAdd() {
    if (!newName.trim() || items.length >= 24) return;
    onChange([...items, { name: newName.trim() }]);
    setNewName("");
  }

  function handleRemove(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  function handleUpdate(idx: number, field: keyof ProfileInterest, value: string) {
    onChange(items.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  }

  const inputStyle: React.CSSProperties = {
    padding: "6px 10px",
    fontSize: 14,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 6,
    color: "#fff",
    boxSizing: "border-box",
  };

  return (
    <div>
      <label style={{ display: "block", fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 8 }}>
        Interests ({items.length}/24)
      </label>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
        {items.map((item, idx) => (
          <div key={idx} style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              style={{ ...inputStyle, flex: 1 }}
              value={item.name}
              onChange={(e) => handleUpdate(idx, "name", e.target.value)}
              placeholder="Interest"
            />
            <input
              style={{ ...inputStyle, flex: 1 }}
              value={item.note || ""}
              onChange={(e) => handleUpdate(idx, "note", e.target.value)}
              placeholder="Note (optional)"
            />
            <button
              type="button"
              onClick={() => handleRemove(idx)}
              style={{ fontSize: 18, color: "rgba(255,255,255,0.3)", background: "none", border: "none", cursor: "pointer", lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      {items.length < 24 && (
        <div style={{ display: "flex", gap: 6 }}>
          <input
            style={{ ...inputStyle, flex: 1 }}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Add interest..."
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAdd(); } }}
          />
          <button
            type="button"
            onClick={handleAdd}
            style={{ padding: "6px 14px", fontSize: 13, fontWeight: 600, background: "#c9933a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
