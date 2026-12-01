"use client";

import { useState, useRef } from "react";

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  maxWidth?: number;
  label?: string;
}

// Formats that support transparency — keep as PNG to preserve alpha
const TRANSPARENT_TYPES = new Set(["image/png", "image/webp", "image/avif"]);

async function resizeImage(file: File, maxWidth: number): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d")!;
      // Keep canvas transparent for formats that support alpha
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // Preserve PNG for transparency; WebP/AVIF get saved as PNG too (canvas can't encode those)
      const outputType = TRANSPARENT_TYPES.has(file.type) ? "image/png" : "image/jpeg";
      canvas.toBlob(
        (blob) => resolve(blob || file),
        outputType,
        0.85
      );
    };
    img.onerror = () => resolve(file); // If canvas can't decode (e.g. AVIF), upload original
    img.src = URL.createObjectURL(file);
  });
}

export default function ImageUploader({
  value,
  onChange,
  folder = "general",
  maxWidth = 1400,
  label = "Image",
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError("");
    setUploading(true);
    try {
      let uploadFile: File | Blob = file;
      if (file.type.startsWith("image/") && file.type !== "image/svg+xml") {
        uploadFile = await resizeImage(file, maxWidth);
      }
      const form = new FormData();
      form.append("file", uploadFile, file.name);
      form.append("folder", folder);
      const res = await fetch("/api/admin/uploads", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  return (
    <div>
      <label style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 6 }}>{label}</label>
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        style={{
          border: "2px dashed rgba(255,255,255,0.15)",
          borderRadius: 10,
          padding: 16,
          textAlign: "center",
          cursor: "pointer",
          background: "rgba(255,255,255,0.03)",
          minHeight: 80,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {value ? (
          <img src={value} alt="" style={{ maxWidth: "100%", maxHeight: 120, borderRadius: 6 }} />
        ) : (
          <span style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
            {uploading ? "Uploading..." : "Drop image here or click to browse"}
          </span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/mp4,video/webm"
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
          style={{ display: "none" }}
        />
      </div>
      {value && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onChange(""); }}
          style={{ marginTop: 6, fontSize: 12, color: "#f87171", background: "none", border: "none", cursor: "pointer" }}
        >
          Remove
        </button>
      )}
      {error && <div style={{ color: "#f87171", fontSize: 12, marginTop: 4 }}>{error}</div>}
    </div>
  );
}
