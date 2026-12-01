"use client";

import { useState } from "react";
import type { PortfolioEntry, PortfolioSettings } from "@/lib/portfolio-types";

interface EntryListProps {
  entries: PortfolioEntry[];
  settings: PortfolioSettings;
  onSelect: (entry: PortfolioEntry) => void;
  onNew: () => void;
}

export default function EntryList({ entries, settings, onSelect, onNew }: EntryListProps) {
  const [search, setSearch] = useState("");
  const [filterSkill, setFilterSkill] = useState("");
  const [filterEng, setFilterEng] = useState("");

  const filtered = entries
    .filter((e) => {
      const q = search.toLowerCase();
      if (q && !e.company.toLowerCase().includes(q) && !e.title.toLowerCase().includes(q) && !e.role.toLowerCase().includes(q)) return false;
      if (filterSkill && !e.skills.includes(filterSkill)) return false;
      if (filterEng && e.engagement !== filterEng) return false;
      return true;
    })
    .sort((a, b) => b.startYear - a.startYear || b.updatedAt - a.updatedAt);

  const engMap = new Map(settings.engagement.map((e) => [e.id, e]));

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search entries..."
          style={{
            flex: 1,
            minWidth: 180,
            padding: "10px 14px",
            fontSize: 14,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 8,
            color: "#fff",
          }}
        />
        <select
          value={filterEng}
          onChange={(e) => setFilterEng(e.target.value)}
          style={{ padding: "10px 14px", fontSize: 14, background: "#1a2035", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, color: "#fff" }}
        >
          <option value="">All types</option>
          {settings.engagement.map((e) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>
        <select
          value={filterSkill}
          onChange={(e) => setFilterSkill(e.target.value)}
          style={{ padding: "10px 14px", fontSize: 14, background: "#1a2035", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, color: "#fff" }}
        >
          <option value="">All skills</option>
          {settings.skills.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <button
          onClick={onNew}
          style={{
            padding: "10px 20px",
            fontSize: 14,
            fontWeight: 600,
            background: "#c9933a",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          + New Entry
        </button>
      </div>

      <div style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", marginBottom: 12 }}>
        {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {filtered.map((entry) => {
          const eng = engMap.get(entry.engagement);
          return (
            <button
              key={entry.id}
              onClick={() => onSelect(entry)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 16px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 10,
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                color: "#fff",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.08)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.04)")}
            >
              {entry.logo && (
                <img src={entry.logo} alt="" style={{ width: 36, height: 36, borderRadius: 6, objectFit: "cover", flexShrink: 0 }} />
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {entry.company}
                </div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {entry.title} · {entry.role}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                {eng && (
                  <span style={{
                    padding: "3px 8px",
                    fontSize: 11,
                    fontWeight: 600,
                    background: eng.color + "22",
                    color: eng.color,
                    borderRadius: 4,
                  }}>
                    {eng.name}
                  </span>
                )}
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.4)" }}>
                  {entry.startMonth && entry.startMonth !== 1 ? `${entry.startMonth}/` : ""}{entry.startYear}{entry.ongoing ? "–Present" : entry.endYear !== entry.startYear ? `–${entry.endYear}` : ""}
                </span>
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: "center", color: "rgba(255,255,255,0.3)", fontSize: 14 }}>
            {entries.length === 0 ? "No entries yet. Create your first one!" : "No entries match your filters."}
          </div>
        )}
      </div>
    </div>
  );
}
