"use client";

import { useEffect } from "react";

interface ToastProps {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}

export default function Toast({ message, type = "success", onClose }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  if (!message) return null;

  const bg = type === "error" ? "rgba(239,68,68,0.15)" : "rgba(34,197,94,0.15)";
  const border = type === "error" ? "rgba(239,68,68,0.3)" : "rgba(34,197,94,0.3)";
  const color = type === "error" ? "#f87171" : "#4ade80";

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        right: 24,
        padding: "12px 20px",
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 10,
        color,
        fontSize: 14,
        fontWeight: 500,
        zIndex: 9999,
        backdropFilter: "blur(12px)",
        maxWidth: 360,
      }}
    >
      {message}
    </div>
  );
}
