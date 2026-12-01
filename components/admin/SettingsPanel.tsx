"use client";

import { useState } from "react";
import type { PortfolioSettings } from "@/lib/portfolio-types";
import CategoryEditor from "./CategoryEditor";
import SeoUploader from "./SeoUploader";

interface SettingsPanelProps {
  settings: PortfolioSettings;
  onSave: (settings: Partial<PortfolioSettings>) => Promise<{ ok: boolean; error?: string; errors?: string[] }>;
}

export default function SettingsPanel({ settings: initial, onSave }: SettingsPanelProps) {
  const [settings, setSettings] = useState({ ...initial });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState("");

  async function handleSave() {
    setErrors([]);
    setSuccess("");
    setSaving(true);
    const result = await onSave(settings);
    setSaving(false);
    if (result.ok) {
      setSuccess("Saved.");
      setTimeout(() => setSuccess(""), 3000);
    } else {
      setErrors(result.errors || [result.error || "Save failed"]);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "10px 14px",
    fontSize: 16,
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 8,
    color: "#fff",
    boxSizing: "border-box",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {errors.length > 0 && (
        <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8 }}>
          {errors.map((e, i) => (
            <div key={i} style={{ color: "#f87171", fontSize: 13 }}>{e}</div>
          ))}
        </div>
      )}
      {success && (
        <div style={{ padding: "10px 14px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 8, color: "#4ade80", fontSize: 13 }}>
          {success}
        </div>
      )}

      <div>
        <label style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>Site Name</label>
        <input style={inputStyle} value={settings.siteName} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} />
      </div>

      <div>
        <label style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>Tagline</label>
        <input style={inputStyle} value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
      </div>

      <CategoryEditor
        label="Engagement Types"
        items={settings.engagement}
        onChange={(items) => setSettings({ ...settings, engagement: items })}
      />

      <CategoryEditor
        label="Skill Categories"
        items={settings.skills.map((s) => ({ ...s }))}
        onChange={(items) => setSettings({ ...settings, skills: items.map((i) => ({ ...i, short: (i as Record<string, string>).short || "" })) })}
        extraFields={[{ key: "short", label: "Short label" }]}
      />

      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 24 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, color: "#fff", marginBottom: 16 }}>SEO & Branding</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <SeoUploader
            label="OG Image (Open Graph)"
            hint="Shown when your site is shared on social media. Recommended: 1200 x 630px."
            value={(settings as PortfolioSettings & { ogImage?: string }).ogImage || ""}
            folder="og"
            accept="image/jpeg,image/png,image/webp"
            onUpload={(url) => setSettings({ ...settings, ogImage: url } as PortfolioSettings & { ogImage: string })}
            onRemove={() => setSettings({ ...settings, ogImage: "" } as PortfolioSettings & { ogImage: string })}
          />
          <SeoUploader
            label="Favicon"
            hint="Small icon shown in browser tabs. Recommended: 32x32 or 64x64px ICO/PNG/SVG."
            value={(settings as PortfolioSettings & { favicon?: string }).favicon || ""}
            folder="favicon"
            accept="image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml"
            onUpload={(url) => setSettings({ ...settings, favicon: url } as PortfolioSettings & { favicon: string })}
            onRemove={() => setSettings({ ...settings, favicon: "" } as PortfolioSettings & { favicon: string })}
          />
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        style={{
          padding: "12px 24px",
          fontSize: 15,
          fontWeight: 600,
          background: saving ? "#555" : "#c9933a",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          cursor: saving ? "not-allowed" : "pointer",
          alignSelf: "flex-start",
        }}
      >
        {saving ? "Saving..." : "Save Settings"}
      </button>
    </div>
  );
}
