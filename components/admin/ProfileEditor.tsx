"use client";

import { useState } from "react";
import type { Profile } from "@/lib/portfolio-types";
import ImageUploader from "./ImageUploader";
import InterestListEditor from "./InterestListEditor";

interface ProfileEditorProps {
  profile: Profile;
  onSave: (profile: Profile) => Promise<{ ok: boolean; error?: string }>;
}

export default function ProfileEditor({ profile: initial, onSave }: ProfileEditorProps) {
  const [profile, setProfile] = useState<Profile>({ ...initial });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSave() {
    setError("");
    setSuccess("");
    setSaving(true);
    const result = await onSave(profile);
    setSaving(false);
    if (result.ok) {
      setSuccess("Saved.");
      setTimeout(() => setSuccess(""), 3000);
    } else {
      setError(result.error || "Save failed");
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {error && (
        <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, color: "#f87171", fontSize: 13 }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ padding: "10px 14px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 8, color: "#4ade80", fontSize: 13 }}>
          {success}
        </div>
      )}

      <ImageUploader
        value={profile.media?.src || ""}
        onChange={(url) => {
          if (!url) {
            setProfile({ ...profile, media: null });
          } else {
            setProfile({
              ...profile,
              media: {
                type: url.match(/\.(mp4|webm)$/i) ? "video" : "image",
                src: url,
                alt: "Profile",
                ...(profile.media || {}),
              },
            });
          }
        }}
        folder="profile"
        label="Profile Photo / Video"
      />

      {profile.media && (
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>Alt Text</label>
            <input
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: 14,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 6,
                color: "#fff",
                boxSizing: "border-box",
              }}
              value={profile.media.alt || ""}
              onChange={(e) => setProfile({ ...profile, media: { ...profile.media!, alt: e.target.value } })}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>Focal Point (CSS)</label>
            <input
              style={{
                width: "100%",
                padding: "8px 12px",
                fontSize: 14,
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 6,
                color: "#fff",
                boxSizing: "border-box",
              }}
              value={profile.media.focus || ""}
              onChange={(e) => setProfile({ ...profile, media: { ...profile.media!, focus: e.target.value } })}
              placeholder="e.g. 50% 30%"
            />
          </div>
        </div>
      )}

      <div>
        <label style={{ display: "block", fontSize: 13, color: "rgba(255,255,255,0.6)", marginBottom: 4 }}>Bio</label>
        <textarea
          style={{
            width: "100%",
            padding: "10px 14px",
            fontSize: 16,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 8,
            color: "#fff",
            boxSizing: "border-box",
            minHeight: 120,
            resize: "vertical",
          }}
          value={profile.bio}
          onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
        />
      </div>

      <InterestListEditor
        items={profile.interests}
        onChange={(items) => setProfile({ ...profile, interests: items })}
      />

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
        {saving ? "Saving..." : "Save Profile"}
      </button>
    </div>
  );
}
