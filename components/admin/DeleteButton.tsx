"use client";

import { useState, useEffect, useRef } from "react";

interface DeleteButtonProps {
  onConfirm: () => void;
  label?: string;
  disabled?: boolean;
}

export default function DeleteButton({ onConfirm, label = "Delete", disabled }: DeleteButtonProps) {
  const [confirming, setConfirming] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, []);

  function handleClick() {
    if (confirming) {
      if (timer.current) clearTimeout(timer.current);
      setConfirming(false);
      onConfirm();
    } else {
      setConfirming(true);
      timer.current = setTimeout(() => setConfirming(false), 3500);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      style={{
        padding: "8px 16px",
        fontSize: 13,
        fontWeight: 600,
        background: confirming ? "#dc2626" : "rgba(239,68,68,0.12)",
        color: confirming ? "#fff" : "#f87171",
        border: `1px solid ${confirming ? "#dc2626" : "rgba(239,68,68,0.25)"}`,
        borderRadius: 8,
        cursor: disabled ? "not-allowed" : "pointer",
        transition: "all 0.2s",
      }}
    >
      {confirming ? "Confirm Delete?" : label}
    </button>
  );
}
