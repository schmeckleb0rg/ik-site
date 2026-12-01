"use client";

import { useState, useRef } from "react";

interface DataPanelProps {
  entryCount: number;
  onImportComplete: () => void;
}

export default function DataPanel({ entryCount, onImportComplete }: DataPanelProps) {
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleExport() {
    try {
      const res = await fetch("/api/admin/export");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    }
  }

  async function handleImport(file: File) {
    setError("");
    setSuccess("");
    setImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        setError(result.errors?.join("\n") || result.error || "Import failed");
      } else {
        setSuccess(`Imported ${result.imported} entries.`);
        onImportComplete();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setImporting(false);
    }
  }

  const btnStyle: React.CSSProperties = {
    padding: "12px 24px",
    fontSize: 14,
    fontWeight: 600,
    borderRadius: 8,
    cursor: "pointer",
    border: "none",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {error && (
        <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, color: "#f87171", fontSize: 13, whiteSpace: "pre-wrap" }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: "10px 14px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 8, color: "#4ade80", fontSize: 13 }}>
          {success}
        </div>
      )}

      <div style={{ padding: 20, background: "rgba(255,255,255,0.04)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 4 }}>Portfolio Stats</div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>{entryCount} work entries</div>
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <button onClick={handleExport} style={{ ...btnStyle, background: "rgba(255,255,255,0.08)", color: "#fff" }}>
          Export JSON Backup
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={importing}
          style={{ ...btnStyle, background: importing ? "#555" : "rgba(255,255,255,0.08)", color: "#fff" }}
        >
          {importing ? "Importing..." : "Import from JSON"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json"
          style={{ display: "none" }}
          onChange={(e) => { if (e.target.files?.[0]) handleImport(e.target.files[0]); }}
        />
      </div>
    </div>
  );
}
