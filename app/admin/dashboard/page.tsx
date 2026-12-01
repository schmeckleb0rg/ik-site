"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { PortfolioEntry, PortfolioSettings, PortfolioData } from "@/lib/portfolio-types";
import EntryList from "@/components/admin/EntryList";
import EntryForm from "@/components/admin/EntryForm";
import SettingsPanel from "@/components/admin/SettingsPanel";
import ProfileEditor from "@/components/admin/ProfileEditor";
import DataPanel from "@/components/admin/DataPanel";
import Toast from "@/components/admin/Toast";
import AnalyticsChart from "@/components/admin/AnalyticsChart";

type Tab = "entries" | "settings" | "data" | "analytics";

const DEFAULT_SETTINGS: PortfolioSettings = {
  siteName: "",
  tagline: "",
  engagement: [],
  skills: [],
  profile: { bio: "", interests: [], media: null },
};

const EMPTY_ENTRY: Partial<PortfolioEntry> & { id: string } = {
  id: "_new",
  company: "",
  title: "",
  role: "",
  industry: "",
  engagement: "",
  startYear: new Date().getFullYear(),
  startMonth: 1,
  endYear: new Date().getFullYear(),
  endMonth: 12,
  ongoing: false,
  region: "",
  location: "",
  locationLat: null,
  locationLng: null,
  clients: [],
  skills: [],
  description: "",
  highlights: [],
  tools: [],
  companySite: "",
  portfolioUrl: "",
  shape: "square",
  logo: "",
  logoStyles: {},
  case: { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] },
  updatedAt: 0,
  programs: [],
};

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("entries");
  const [data, setData] = useState<PortfolioData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<(Partial<PortfolioEntry> & { id: string }) | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/portfolio", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setData({ settings: d.settings || DEFAULT_SETTINGS, entries: d.entries || [] });
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  }

  async function handleSaveEntry(entry: Partial<PortfolioEntry> & { id: string }) {
    const res = await fetch(`/api/admin/entries/${entry.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    const result = await res.json();
    if (!res.ok) return { ok: false, errors: result.errors, error: result.error };
    setToast({ message: isNew ? "Added. It's live on the site." : "Saved.", type: "success" });
    setEditing(null);
    setIsNew(false);
    fetchData();
    return { ok: true };
  }

  async function handleLinkGroup(entryId: string, companyGroup: string) {
    await fetch(`/api/admin/entries/${entryId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: entryId, companyGroup }),
    });
    fetchData();
  }

  async function handleDeleteEntry() {
    if (!editing) return;
    const res = await fetch(`/api/admin/entries/${editing.id}`, { method: "DELETE" });
    if (res.ok) {
      setToast({ message: "Deleted.", type: "success" });
      setEditing(null);
      fetchData();
    } else {
      setToast({ message: "Delete failed.", type: "error" });
    }
  }

  async function handleSaveSettings(settings: Partial<PortfolioSettings>) {
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    const result = await res.json();
    if (!res.ok) return { ok: false, errors: result.errors, error: result.error };
    fetchData();
    return { ok: true };
  }

  async function handleSaveProfile(profile: PortfolioSettings["profile"]) {
    return handleSaveSettings({ profile });
  }

  const SKILL_COLORS = ["#E06C75", "#61AFEF", "#98C379", "#D19A66", "#C678DD", "#56B6C2", "#BE5046", "#7EC8E3", "#E5C07B", "#FF6B6B"];

  async function handleAddSkill(name: string): Promise<{ ok: boolean; skill?: { id: string; name: string; color: string } }> {
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    if (!id) return { ok: false };
    const current = data?.settings || DEFAULT_SETTINGS;
    if (current.skills.some((s) => s.id === id)) {
      return { ok: true, skill: current.skills.find((s) => s.id === id)! };
    }
    const color = SKILL_COLORS[current.skills.length % SKILL_COLORS.length];
    const newSkill = { id, name: name.trim(), short: name.trim().slice(0, 12), color, desc: "" };
    const updated = { ...current, skills: [...current.skills, newSkill] };
    const result = await handleSaveSettings(updated);
    if (result?.ok) {
      return { ok: true, skill: newSkill };
    }
    return { ok: false };
  }

  const settings = data?.settings || DEFAULT_SETTINGS;
  const entries = data?.entries || [];

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f1420", color: "rgba(255,255,255,0.5)", fontFamily: "system-ui, sans-serif" }}>
        Loading...
      </div>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: "entries", label: "Entries" },
    { key: "settings", label: "Settings" },
    { key: "data", label: "Data" },
    { key: "analytics", label: "Analytics" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0f1420", fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <header style={{ position: "sticky", top: 0, zIndex: 50, background: "#0f1420", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "0 20px" }}>
        <div style={{ maxWidth: 960, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 56 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontSize: 16, fontWeight: 700, color: "#c9933a" }}>Admin</span>
            <div style={{ display: "flex", gap: 2 }}>
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => { setTab(t.key); setEditing(null); }}
                  style={{
                    padding: "8px 14px",
                    fontSize: 13,
                    fontWeight: 600,
                    background: tab === t.key ? "rgba(255,255,255,0.08)" : "transparent",
                    color: tab === t.key ? "#fff" : "rgba(255,255,255,0.4)",
                    border: "none",
                    borderRadius: 6,
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <a href="/" target="_blank" rel="noopener" style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>
              View Site
            </a>
            <button onClick={handleLogout} style={{ fontSize: 13, color: "rgba(255,255,255,0.4)", background: "none", border: "none", cursor: "pointer" }}>
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main style={{ maxWidth: 960, margin: "0 auto", padding: 20 }}>
        {tab === "entries" && !editing && (
          <EntryList
            entries={entries}
            settings={settings}
            onSelect={(e) => { setEditing(e); setIsNew(false); }}
            onNew={() => { setEditing({ ...EMPTY_ENTRY }); setIsNew(true); }}
          />
        )}

        {tab === "entries" && editing && (
          <EntryForm
            entry={editing}
            settings={settings}
            isNew={isNew}
            onSave={handleSaveEntry}
            onDelete={isNew ? undefined : handleDeleteEntry}
            onCancel={() => { setEditing(null); setIsNew(false); }}
            onAddSkill={handleAddSkill}
            existingGroups={[...new Set(entries.map((e) => e.companyGroup).filter(Boolean))] as string[]}
            companyGroupMap={Object.fromEntries(
              entries
                .filter((e) => e.company)
                .map((e) => [e.company.trim().toLowerCase(), e.companyGroup || e.company.trim()])
            )}
            allEntries={entries}
            onLinkGroup={handleLinkGroup}
          />
        )}

        {tab === "settings" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", marginBottom: 16 }}>Site Settings</h2>
              <SettingsPanel settings={settings} onSave={handleSaveSettings} />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", marginBottom: 16 }}>Profile</h2>
              <ProfileEditor profile={settings.profile} onSave={handleSaveProfile} />
            </div>
          </div>
        )}

        {tab === "data" && (
          <DataPanel entryCount={entries.length} onImportComplete={fetchData} />
        )}

        {tab === "analytics" && (
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", marginBottom: 16 }}>Site Traffic</h2>
            <AnalyticsChart />
          </div>
        )}
      </main>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}
