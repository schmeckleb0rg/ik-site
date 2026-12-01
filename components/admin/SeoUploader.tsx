"use client";

import { useState, useRef } from "react";

interface SeoUploaderProps {
  label: string;
  hint: string;
  value: string;
  folder: string;
  accept?: string;
  onUpload: (url: string) => void;
  onRemove: () => void;
}

export default function SeoUploader({ label, hint, value, folder, accept = "image/*", onUpload, onRemove }: SeoUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setUploading(true);

    // Show preview
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: fd });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Upload failed");
      }
      const { url } = await res.json();
      onUpload(url);
      setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setPreview(null);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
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

  const displayUrl = preview || value;

  return (
    <div style={{ padding: 16, background: "rgba(255,255,255,0.03)", borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <label style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{label}</label>
        {value && (
          <button
            type="button"
            onClick={onRemove}
            style={{ fontSize: 12, color: "#f87171", background: "none", border: "none", cursor: "pointer" }}
          >
            Remove
          </button>
        )}
      </div>
      <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", margin: "0 0 10px" }}>{hint}</p>

      {displayUrl && (
        <div style={{
          marginBottom: 10,
          borderRadius: 6,
          overflow: "hidden",
          border: "1px solid rgba(255,255,255,0.1)",
          maxWidth: label.includes("Favicon") ? 64 : 300,
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={displayUrl} alt={label} style={{ width: "100%", display: "block" }} />
        </div>
      )}

      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          onChange={handleFile}
          style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}
        />
        {uploading && <span style={{ fontSize: 12, color: "#c9933a" }}>Uploading...</span>}
      </div>

      {value && (
        <input
          style={{ ...inputStyle, marginTop: 8 }}
          value={value}
          readOnly
          title="Current URL"
        />
      )}

      {error && <p style={{ color: "#f87171", fontSize: 12, margin: "6px 0 0" }}>{error}</p>}
    </div>
  );
}
