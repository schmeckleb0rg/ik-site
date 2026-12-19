"use client";

import { useState } from "react";
import type { MediaItem } from "@/lib/portfolio-types";
import ImageUploader from "./ImageUploader";

interface MediaEditorProps {
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  folder?: string;
}

const MEDIA_TYPES: { value: MediaItem["type"]; label: string }[] = [
  { value: "image", label: "Image" },
  { value: "video", label: "Video" },
  { value: "embed", label: "Embed" },
  { value: "file", label: "File" },
  { value: "text", label: "Text" },
];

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

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11,
  color: "rgba(255,255,255,0.5)",
  marginBottom: 2,
};

const btnStyle: React.CSSProperties = {
  padding: "4px 10px",
  fontSize: 12,
  background: "rgba(255,255,255,0.08)",
  border: "1px solid rgba(255,255,255,0.15)",
  borderRadius: 6,
  color: "#fff",
  cursor: "pointer",
};

export default function MediaEditor({ items, onChange, folder = "media" }: MediaEditorProps) {
  const [expanded, setExpanded] = useState<number | null>(null);

  function add() {
    onChange([...items, { id: crypto.randomUUID(), type: "image", src: "" }]);
    setExpanded(items.length);
  }

  function remove(i: number) {
    onChange(items.filter((_, idx) => idx !== i));
    if (expanded === i) setExpanded(null);
  }

  function update(i: number, patch: Partial<MediaItem>) {
    onChange(items.map((m, idx) => (idx === i ? { ...m, ...patch } : m)));
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    if (expanded === i) setExpanded(j);
    else if (expanded === j) setExpanded(i);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {items.map((m, i) => (
        <div
          key={m.id || i}
          style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8,
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 10px",
              cursor: "pointer",
            }}
            onClick={() => setExpanded(expanded === i ? null : i)}
          >
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {m.type}
            </span>
            <span style={{ fontSize: 13, color: "#fff", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {m.caption || m.src || "(empty)"}
            </span>
            <button type="button" style={btnStyle} onClick={(e) => { e.stopPropagation(); move(i, -1); }} disabled={i === 0}>
              ↑
            </button>
            <button type="button" style={btnStyle} onClick={(e) => { e.stopPropagation(); move(i, 1); }} disabled={i === items.length - 1}>
              ↓
            </button>
            <button type="button" style={{ ...btnStyle, color: "#f87171" }} onClick={(e) => { e.stopPropagation(); remove(i); }}>
              ×
            </button>
          </div>

          {/* Expanded content */}
          {expanded === i && (
            <div style={{ padding: "0 10px 10px", display: "flex", flexDirection: "column", gap: 8 }}>
              <div>
                <label style={labelStyle}>Type</label>
                <select
                  style={{ ...inputStyle, background: "#1a2035" }}
                  value={m.type}
                  onChange={(e) => update(i, { type: e.target.value as MediaItem["type"] })}
                >
                  {MEDIA_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              {m.type === "image" && (
                <ImageUploader
                  value={m.src}
                  onChange={(url) => update(i, { src: url })}
                  folder={folder}
                  maxWidth={1200}
                  label="Image"
                />
              )}

              {(m.type === "video" || m.type === "embed") && (
                <div>
                  <label style={labelStyle}>{m.type === "video" ? "Video URL" : "Embed URL"}</label>
                  <input
                    style={inputStyle}
                    value={m.src}
                    placeholder={m.type === "video" ? "https://..." : "https://..."}
                    onChange={(e) => update(i, { src: e.target.value })}
                  />
                </div>
              )}

              {m.type === "video" && (
                <ImageUploader
                  value={m.thumbnail || ""}
                  onChange={(url) => update(i, { thumbnail: url })}
                  folder={folder}
                  maxWidth={800}
                  label="Thumbnail (optional)"
                />
              )}

              {m.type === "file" && (
                <div>
                  <label style={labelStyle}>File URL</label>
                  <input
                    style={inputStyle}
                    value={m.src}
                    placeholder="https://..."
                    onChange={(e) => update(i, { src: e.target.value })}
                  />
                  <div style={{ marginTop: 4 }}>
                    <label style={labelStyle}>MIME Type (optional)</label>
                    <input
                      style={inputStyle}
                      value={m.mimeType || ""}
                      placeholder="application/pdf"
                      onChange={(e) => update(i, { mimeType: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {m.type === "text" && (
                <div>
                  <label style={labelStyle}>Text Content</label>
                  <textarea
                    style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
                    value={m.src}
                    onChange={(e) => update(i, { src: e.target.value })}
                  />
                </div>
              )}

              <div>
                <label style={labelStyle}>Caption (optional)</label>
                <input
                  style={inputStyle}
                  value={m.caption || ""}
                  placeholder="Describe this media..."
                  onChange={(e) => update(i, { caption: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>
      ))}

      <button
        type="button"
        onClick={add}
        style={{
          ...btnStyle,
          alignSelf: "flex-start",
          padding: "6px 14px",
          fontSize: 13,
        }}
      >
        + Add Media
      </button>
    </div>
  );
}
