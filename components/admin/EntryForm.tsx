"use client";

import { useState, useMemo } from "react";
import type { PortfolioEntry, PortfolioSettings, EducationProgram, LogoPlacement, LogoStyles, Subproject, MediaItem } from "@/lib/portfolio-types";
import ImageUploader from "./ImageUploader";
import MediaEditor from "./MediaEditor";
import DeleteButton from "./DeleteButton";
import LocationSearch from "./LocationSearch";

interface EntryFormProps {
  entry: Partial<PortfolioEntry> & { id: string };
  settings: PortfolioSettings;
  isNew: boolean;
  onSave: (entry: Partial<PortfolioEntry> & { id: string }) => Promise<{ ok: boolean; error?: string; errors?: string[] }>;
  onDelete?: () => Promise<void>;
  onCancel: () => void;
  onAddSkill?: (name: string) => Promise<{ ok: boolean; skill?: { id: string; name: string; color: string } }>;
  existingGroups?: string[];
  /** Maps company name (lowercase) → companyGroup for auto-linking */
  companyGroupMap?: Record<string, string>;
  /** All existing entries — used for auto-linking when company matches */
  allEntries?: (Partial<PortfolioEntry> & { id: string })[];
  /** Called to update an existing entry's companyGroup when linking */
  onLinkGroup?: (entryId: string, companyGroup: string) => Promise<void>;
}

const SHAPES: PortfolioEntry["shape"][] = ["square", "wide", "vertical", "banner"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function computeDurationMonths(entry: Partial<PortfolioEntry>): number {
  const sy = entry.startYear ?? 0;
  const sm = entry.startMonth ?? 1;
  if (!sy) return 0;
  let ey: number, em: number;
  if (entry.ongoing) {
    const now = new Date();
    ey = now.getFullYear();
    em = now.getMonth() + 1;
  } else {
    ey = entry.endYear ?? sy;
    em = entry.endMonth ?? 12;
  }
  const months = (ey - sy) * 12 + (em - sm) + 1;
  return Math.max(0, months);
}

function formatDuration(months: number): string {
  if (months <= 0) return "";
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y > 0) parts.push(`${y} yr${y !== 1 ? "s" : ""}`);
  if (m > 0) parts.push(`${m} mo${m !== 1 ? "s" : ""}`);
  return parts.join(", ");
}

export default function EntryForm({ entry: initial, settings, isNew, onSave, onDelete, onCancel, onAddSkill, existingGroups, companyGroupMap, allEntries, onLinkGroup }: EntryFormProps) {
  const [entry, setEntry] = useState({ ...initial });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [section, setSection] = useState<"basics" | "skills" | "story" | "logo" | "case" | "subprojects">("basics");
  const [newSkillName, setNewSkillName] = useState("");
  const [addingSkill, setAddingSkill] = useState(false);
  const [companyMatch, setCompanyMatch] = useState<(Partial<PortfolioEntry> & { id: string }) | null>(null);

  const isEducation = entry.engagement === "education";
  const duration = useMemo(() => computeDurationMonths(entry), [entry.startYear, entry.startMonth, entry.endYear, entry.endMonth, entry.ongoing]);

  function set<K extends keyof PortfolioEntry>(key: K, value: PortfolioEntry[K]) {
    setEntry((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setErrors([]);
    setSaving(true);
    const result = await onSave(entry);
    setSaving(false);
    if (!result.ok) {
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

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 13,
    color: "rgba(255,255,255,0.6)",
    marginBottom: 4,
  };

  const selectStyle: React.CSSProperties = {
    ...inputStyle,
    background: "#1a2035",
  };

  const tabs = [
    { key: "basics", label: "Basics" },
    { key: "skills", label: "Skills & Tools" },
    { key: "story", label: "Story" },
    { key: "logo", label: "Logo & Layout" },
    { key: "case", label: "Case Study" },
    { key: "subprojects", label: "Subprojects" },
  ] as const;

  // ── Education programs (subschool → majors/minors) ──
  const programs: EducationProgram[] = entry.programs || [];

  function addProgram() {
    set("programs", [...programs, { subSchool: "", majors: [], minors: [] }]);
  }
  function removeProgram(i: number) {
    set("programs", programs.filter((_, idx) => idx !== i));
  }
  function updateProgramField(i: number, field: "subSchool", value: string) {
    const updated = [...programs];
    updated[i] = { ...updated[i], [field]: value };
    set("programs", updated);
  }
  function addMajor(progIdx: number) {
    const updated = [...programs];
    updated[progIdx] = { ...updated[progIdx], majors: [...updated[progIdx].majors, ""] };
    set("programs", updated);
  }
  function updateMajor(progIdx: number, majorIdx: number, value: string) {
    const updated = [...programs];
    const majors = [...updated[progIdx].majors];
    majors[majorIdx] = value;
    updated[progIdx] = { ...updated[progIdx], majors };
    set("programs", updated);
  }
  function removeMajor(progIdx: number, majorIdx: number) {
    const updated = [...programs];
    updated[progIdx] = { ...updated[progIdx], majors: updated[progIdx].majors.filter((_, i) => i !== majorIdx) };
    set("programs", updated);
  }
  function addMinor(progIdx: number) {
    const updated = [...programs];
    updated[progIdx] = { ...updated[progIdx], minors: [...updated[progIdx].minors, ""] };
    set("programs", updated);
  }
  function updateMinor(progIdx: number, minorIdx: number, value: string) {
    const updated = [...programs];
    const minors = [...updated[progIdx].minors];
    minors[minorIdx] = value;
    updated[progIdx] = { ...updated[progIdx], minors };
    set("programs", updated);
  }
  function removeMinor(progIdx: number, minorIdx: number) {
    const updated = [...programs];
    updated[progIdx] = { ...updated[progIdx], minors: updated[progIdx].minors.filter((_, i) => i !== minorIdx) };
    set("programs", updated);
  }
  function updateProgramImage(progIdx: number, url: string) {
    const updated = [...programs];
    updated[progIdx] = { ...updated[progIdx], image: url };
    set("programs", updated);
  }

  // ── Subprojects ──
  const subprojects: Subproject[] = entry.subprojects || [];

  function addSubproject() {
    set("subprojects", [...subprojects, { id: crypto.randomUUID(), title: "", description: "", media: [] }]);
  }
  function removeSubproject(i: number) {
    set("subprojects", subprojects.filter((_, idx) => idx !== i));
  }
  function updateSubproject(i: number, patch: Partial<Subproject>) {
    const updated = [...subprojects];
    updated[i] = { ...updated[i], ...patch };
    set("subprojects", updated);
  }

  const cardStyle: React.CSSProperties = {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 10,
    padding: 14,
  };

  const chipBtnStyle: React.CSSProperties = {
    padding: "4px 10px",
    fontSize: 12,
    color: "#c9933a",
    background: "rgba(201,147,58,0.1)",
    border: "1px solid rgba(201,147,58,0.2)",
    borderRadius: 5,
    cursor: "pointer",
  };

  const removeBtnStyle: React.CSSProperties = {
    padding: "6px",
    fontSize: 13,
    color: "#f87171",
    background: "none",
    border: "none",
    cursor: "pointer",
    flexShrink: 0,
    lineHeight: 1,
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <button onClick={onCancel} style={{ fontSize: 14, color: "rgba(255,255,255,0.5)", background: "none", border: "none", cursor: "pointer" }}>
          ← Back to list
        </button>
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: 0 }}>
          {isNew ? "New Entry" : entry.company || "Edit Entry"}
        </h2>
      </div>

      {errors.length > 0 && (
        <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, marginBottom: 16 }}>
          {errors.map((e, i) => (
            <div key={i} style={{ color: "#f87171", fontSize: 13 }}>{e}</div>
          ))}
        </div>
      )}

      {/* Section tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, overflowX: "auto" }}>
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setSection(t.key)}
            style={{
              padding: "8px 14px",
              fontSize: 13,
              fontWeight: 600,
              background: section === t.key ? "rgba(201,147,58,0.2)" : "rgba(255,255,255,0.04)",
              color: section === t.key ? "#c9933a" : "rgba(255,255,255,0.5)",
              border: `1px solid ${section === t.key ? "rgba(201,147,58,0.3)" : "rgba(255,255,255,0.08)"}`,
              borderRadius: 6,
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Basics */}
      {section === "basics" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={labelStyle}>Engagement Type *</label>
            <select
              style={selectStyle}
              value={entry.engagement || ""}
              onChange={(e) => set("engagement", e.target.value)}
            >
              <option value="">Select...</option>
              {settings.engagement.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>

          {/* Adaptive labels based on engagement type */}
          <div>
            <label style={labelStyle}>{isEducation ? "School *" : "Company *"}</label>
            <input
              list="existing-companies"
              style={inputStyle}
              value={entry.company || ""}
              onChange={(e) => {
                const val = e.target.value;
                set("company", val);
                // Check for matching existing company (case-insensitive)
                if (allEntries && val.trim()) {
                  const key = val.trim().toLowerCase();
                  const match = allEntries.find(x => x.id !== entry.id && x.company?.trim().toLowerCase() === key);
                  setCompanyMatch(match || null);
                } else {
                  setCompanyMatch(null);
                }
              }}
              placeholder={isEducation ? "e.g. New York University" : ""}
            />
            {allEntries && allEntries.length > 0 && (
              <datalist id="existing-companies">
                {[...new Set(allEntries.filter(x => x.id !== entry.id && x.company).map(x => x.company!.trim()))].map(name => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            )}
            {companyMatch && !entry.companyGroup && (
              <button
                type="button"
                onClick={() => {
                  const groupName = companyMatch.companyGroup || companyMatch.company || entry.company || "";
                  setEntry(prev => ({
                    ...prev,
                    companyGroup: groupName,
                    logo: prev.logo || companyMatch.logo || "",
                    location: prev.location || companyMatch.location || "",
                    locationLat: prev.locationLat ?? companyMatch.locationLat ?? null,
                    locationLng: prev.locationLng ?? companyMatch.locationLng ?? null,
                    region: prev.region || companyMatch.region || "",
                    companySite: prev.companySite || companyMatch.companySite || "",
                  }));
                  // Also set companyGroup on the matched entry if it doesn't have one
                  if (!companyMatch.companyGroup && onLinkGroup && companyMatch.id) {
                    onLinkGroup(companyMatch.id, groupName);
                  }
                  setCompanyMatch(null);
                }}
                style={{
                  width: "100%",
                  marginTop: 6,
                  padding: "10px 14px",
                  fontSize: 13,
                  fontWeight: 500,
                  textAlign: "left",
                  background: "rgba(201,147,58,0.1)",
                  border: "1px solid rgba(201,147,58,0.3)",
                  borderRadius: 8,
                  color: "#c9933a",
                  cursor: "pointer",
                }}
              >
                Link to existing <strong>{companyMatch.company}</strong> entry? This will copy the logo, location, and group them together.
              </button>
            )}
          </div>

          {/* Education: nested subschools with majors & minors */}
          {isEducation && (
            <div>
              <label style={{ ...labelStyle, marginBottom: 8 }}>Programs (Subschools, Majors & Minors)</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {programs.map((prog, pi) => (
                  <div key={pi} style={cardStyle}>
                    {/* Subschool name */}
                    <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
                      <input
                        style={{ ...inputStyle, fontSize: 15, fontWeight: 600 }}
                        value={prog.subSchool}
                        onChange={(e) => updateProgramField(pi, "subSchool", e.target.value)}
                        placeholder="Subschool name, e.g. Tisch School of the Arts"
                      />
                      <button type="button" onClick={() => removeProgram(pi)} style={removeBtnStyle} title="Remove subschool">✕</button>
                    </div>

                    {/* Subschool image */}
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Logo / Image</div>
                      <ImageUploader
                        value={prog.image || ""}
                        onChange={(url) => updateProgramImage(pi, url)}
                        folder="programs"
                        maxWidth={400}
                        label="Upload subschool image"
                      />
                    </div>

                    {/* Majors */}
                    <div style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Majors</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {prog.majors.map((major, mi) => (
                          <div key={mi} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              style={{ ...inputStyle, fontSize: 14 }}
                              value={major}
                              onChange={(e) => updateMajor(pi, mi, e.target.value)}
                              placeholder="e.g. Film & Television Production"
                            />
                            <button type="button" onClick={() => removeMajor(pi, mi)} style={removeBtnStyle}>✕</button>
                          </div>
                        ))}
                        <button type="button" onClick={() => addMajor(pi)} style={chipBtnStyle}>+ Major</button>
                      </div>
                    </div>

                    {/* Minors */}
                    <div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 4, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Minors</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {prog.minors.map((minor, mi) => (
                          <div key={mi} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            <input
                              style={{ ...inputStyle, fontSize: 14 }}
                              value={minor}
                              onChange={(e) => updateMinor(pi, mi, e.target.value)}
                              placeholder="e.g. Minor in Producing"
                            />
                            <button type="button" onClick={() => removeMinor(pi, mi)} style={removeBtnStyle}>✕</button>
                          </div>
                        ))}
                        <button type="button" onClick={() => addMinor(pi)} style={chipBtnStyle}>+ Minor</button>
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addProgram}
                  style={{
                    alignSelf: "flex-start",
                    padding: "8px 16px",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#c9933a",
                    background: "rgba(201,147,58,0.1)",
                    border: "1px dashed rgba(201,147,58,0.3)",
                    borderRadius: 8,
                    cursor: "pointer",
                  }}
                >
                  + Add Subschool
                </button>
              </div>
            </div>
          )}

          <div>
            <label style={labelStyle}>{isEducation ? "Degree / Program" : "Project Title"}</label>
            <input style={inputStyle} value={entry.title || ""} onChange={(e) => set("title", e.target.value)} placeholder={isEducation ? "e.g. Bachelor of Fine Arts" : ""} />
          </div>
          <div>
            <label style={labelStyle}>{isEducation ? "Student Title / Focus" : "Role"}</label>
            <input style={inputStyle} value={entry.role || ""} onChange={(e) => set("role", e.target.value)} placeholder={isEducation ? "e.g. Student" : ""} />
          </div>
          {!isEducation && (
            <div>
              <label style={labelStyle}>Industry Tags <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>(press Enter to add)</span></label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                {(entry.industry || "").split(",").map(t => t.trim()).filter(Boolean).map((tag, i) => (
                  <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 10px", fontSize: 13, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 5, color: "#fff" }}>
                    {tag}
                    <button type="button" onClick={() => {
                      const tags = (entry.industry || "").split(",").map(t => t.trim()).filter(Boolean);
                      tags.splice(i, 1);
                      set("industry", tags.join(", "));
                    }} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: 13, padding: 0, lineHeight: 1 }}>✕</button>
                  </span>
                ))}
              </div>
              <input
                style={inputStyle}
                placeholder="e.g. Film & Television"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const val = (e.target as HTMLInputElement).value.trim();
                    if (!val) return;
                    const existing = (entry.industry || "").split(",").map(t => t.trim()).filter(Boolean);
                    if (!existing.includes(val)) {
                      set("industry", [...existing, val].join(", "));
                    }
                    (e.target as HTMLInputElement).value = "";
                  }
                }}
              />
            </div>
          )}

          {!isEducation && (
            <div>
              <label style={labelStyle}>
                Company Group{" "}
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)" }}>(optional — group multiple roles at the same company)</span>
              </label>
              <input
                list="company-groups"
                style={inputStyle}
                value={entry.companyGroup || ""}
                onChange={(e) => set("companyGroup", e.target.value || undefined)}
                placeholder="e.g. Google"
              />
              {existingGroups && existingGroups.length > 0 && (
                <datalist id="company-groups">
                  {existingGroups.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
              )}
            </div>
          )}

          {/* Date fields with month selectors */}
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Start Month</label>
              <select style={selectStyle} value={entry.startMonth ?? 1} onChange={(e) => set("startMonth", Number(e.target.value))}>
                {MONTHS.map((m, i) => (
                  <option key={i} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Start Year *</label>
              <input style={inputStyle} type="number" inputMode="numeric" value={entry.startYear ?? ""} onChange={(e) => set("startYear", Number(e.target.value))} />
            </div>
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>End Month</label>
              <select style={selectStyle} value={entry.ongoing ? "" : (entry.endMonth ?? 12)} disabled={entry.ongoing} onChange={(e) => set("endMonth", Number(e.target.value))}>
                <option value="">—</option>
                {MONTHS.map((m, i) => (
                  <option key={i} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>End Year</label>
              <input style={inputStyle} type="number" inputMode="numeric" value={entry.ongoing ? "" : (entry.endYear ?? "")} disabled={entry.ongoing} onChange={(e) => set("endYear", Number(e.target.value))} />
            </div>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "rgba(255,255,255,0.7)", cursor: "pointer" }}>
            <input type="checkbox" checked={entry.ongoing ?? false} onChange={(e) => set("ongoing", e.target.checked)} style={{ width: 18, height: 18 }} />
            Ongoing / Present
          </label>
          {duration > 0 && (
            <div style={{ fontSize: 13, color: "rgba(201,147,58,0.8)", background: "rgba(201,147,58,0.08)", padding: "8px 12px", borderRadius: 6 }}>
              Duration: {formatDuration(duration)} ({duration} months)
            </div>
          )}

          <div>
            <label style={labelStyle}>Region</label>
            <input style={inputStyle} value={entry.region || ""} onChange={(e) => set("region", e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Location</label>
            <LocationSearch
              value={entry.location || ""}
              lat={entry.locationLat ?? null}
              lng={entry.locationLng ?? null}
              onChange={(loc, lat, lng) => {
                setEntry((prev) => ({ ...prev, location: loc, locationLat: lat, locationLng: lng }));
              }}
              inputStyle={inputStyle}
            />
          </div>
          <div>
            <label style={labelStyle}>{isEducation ? "School Website" : "Company Website"}</label>
            <input style={inputStyle} type="url" value={entry.companySite || ""} onChange={(e) => set("companySite", e.target.value)} placeholder="https://" />
          </div>
          <div>
            <label style={labelStyle}>Portfolio URL</label>
            <input style={inputStyle} type="url" value={entry.portfolioUrl || ""} onChange={(e) => set("portfolioUrl", e.target.value)} placeholder="https://" />
          </div>
        </div>
      )}

      {/* Skills & Tools */}
      {section === "skills" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={labelStyle}>Skill Categories</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {settings.skills.map((s) => {
                const active = (entry.skills || []).includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => set("skills", active ? (entry.skills || []).filter((x) => x !== s.id) : [...(entry.skills || []), s.id])}
                    style={{
                      padding: "6px 12px",
                      fontSize: 13,
                      fontWeight: 500,
                      background: active ? s.color + "33" : "rgba(255,255,255,0.04)",
                      color: active ? s.color : "rgba(255,255,255,0.5)",
                      border: `1px solid ${active ? s.color + "55" : "rgba(255,255,255,0.08)"}`,
                      borderRadius: 6,
                      cursor: "pointer",
                    }}
                  >
                    {s.name}
                  </button>
                );
              })}
              {onAddSkill && (
                addingSkill ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const name = newSkillName.trim();
                      if (!name) return;
                      const result = await onAddSkill(name);
                      if (result.ok && result.skill) {
                        set("skills", [...(entry.skills || []), result.skill.id]);
                        setNewSkillName("");
                        setAddingSkill(false);
                      }
                    }}
                    style={{ display: "flex", gap: 4, alignItems: "center" }}
                  >
                    <input
                      autoFocus
                      value={newSkillName}
                      onChange={(e) => setNewSkillName(e.target.value)}
                      placeholder="Skill name"
                      style={{
                        padding: "6px 10px",
                        fontSize: 13,
                        background: "rgba(255,255,255,0.08)",
                        border: "1px solid rgba(255,255,255,0.2)",
                        borderRadius: 6,
                        color: "#fff",
                        width: 140,
                      }}
                      onKeyDown={(e) => { if (e.key === "Escape") { setAddingSkill(false); setNewSkillName(""); } }}
                    />
                    <button type="submit" style={{ padding: "6px 10px", fontSize: 12, fontWeight: 600, background: "#c9933a", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer" }}>Add</button>
                    <button type="button" onClick={() => { setAddingSkill(false); setNewSkillName(""); }} style={{ padding: "6px 8px", fontSize: 12, background: "transparent", color: "rgba(255,255,255,0.4)", border: "none", cursor: "pointer" }}>Cancel</button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAddingSkill(true)}
                    style={{
                      padding: "6px 12px",
                      fontSize: 13,
                      fontWeight: 500,
                      background: "rgba(255,255,255,0.04)",
                      color: "rgba(255,255,255,0.4)",
                      border: "1px dashed rgba(255,255,255,0.15)",
                      borderRadius: 6,
                      cursor: "pointer",
                    }}
                  >
                    + New Skill
                  </button>
                )
              )}
            </div>
          </div>
          <div>
            <label style={labelStyle}>Clients (comma separated)</label>
            <input style={inputStyle} value={(entry.clients || []).join(", ")} onChange={(e) => set("clients", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
          </div>
          <div>
            <label style={labelStyle}>Tools (comma separated)</label>
            <input style={inputStyle} value={(entry.tools || []).join(", ")} onChange={(e) => set("tools", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
          </div>
        </div>
      )}

      {/* Story */}
      {section === "story" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={labelStyle}>Description *</label>
            <textarea
              style={{ ...inputStyle, minHeight: 100, resize: "vertical" }}
              value={entry.description || ""}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          <div>
            <label style={labelStyle}>Highlights (one per line)</label>
            <textarea
              style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
              value={(entry.highlights || []).join("\n")}
              onChange={(e) => set("highlights", e.target.value.split("\n").filter(Boolean))}
            />
          </div>
        </div>
      )}

      {/* Logo & Layout */}
      {section === "logo" && (() => {
        const shapeSpecs: Record<string, { w: number; h: number; label: string }> = {
          square: { w: 400, h: 400, label: "400 × 400 px" },
          wide: { w: 800, h: 240, label: "800 × 240 px" },
          vertical: { w: 240, h: 700, label: "240 × 700 px" },
          banner: { w: 1000, h: 240, label: "1000 × 240 px" },
        };
        const spec = shapeSpecs[entry.shape || "square"];
        const logoStyles: LogoStyles = entry.logoStyles || {};
        const DEFAULT_PLACEMENT: LogoPlacement = { scale: 1, x: 50, y: 50 };

        function getPlacement(shape: string): LogoPlacement {
          return logoStyles[shape as keyof LogoStyles] || DEFAULT_PLACEMENT;
        }
        function setPlacement(shape: string, p: Partial<LogoPlacement>) {
          const current = getPlacement(shape);
          set("logoStyles", { ...logoStyles, [shape]: { ...current, ...p } });
        }

        // Preview dimensions for each shape
        const previewSizes: Record<string, { w: number; h: number }> = {
          square: { w: 160, h: 160 },
          wide: { w: 220, h: 66 },
          vertical: { w: 100, h: 290 },
          banner: { w: 260, h: 62 },
        };

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <ImageUploader value={entry.logo || ""} onChange={(url) => set("logo", url)} folder="logos" maxWidth={600} label={isEducation ? "School Logo" : "Logo"} />
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", background: "rgba(255,255,255,0.03)", padding: "10px 12px", borderRadius: 6 }}>
              <strong style={{ color: "rgba(255,255,255,0.6)" }}>Recommended specs:</strong>
              <div style={{ marginTop: 4 }}>Dimensions: {spec.label} (for &ldquo;{entry.shape || "square"}&rdquo; shape)</div>
              <div>Format: Transparent PNG or WebP preferred</div>
              <div>Max file size: 10 MB (smaller is better for load speed)</div>
            </div>
            <div>
              <label style={labelStyle}>Card Shape</label>
              <div style={{ display: "flex", gap: 6 }}>
                {SHAPES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => set("shape", s)}
                    style={{
                      padding: "8px 14px",
                      fontSize: 13,
                      fontWeight: 500,
                      background: entry.shape === s ? "rgba(201,147,58,0.2)" : "rgba(255,255,255,0.04)",
                      color: entry.shape === s ? "#c9933a" : "rgba(255,255,255,0.5)",
                      border: `1px solid ${entry.shape === s ? "rgba(201,147,58,0.3)" : "rgba(255,255,255,0.08)"}`,
                      borderRadius: 6,
                      cursor: "pointer",
                      textTransform: "capitalize",
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Per-shape logo placement editor */}
            <div>
              <label style={{ ...labelStyle, marginBottom: 10 }}>Logo Size & Position (per shape)</label>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {SHAPES.map((shape) => {
                  const p = getPlacement(shape);
                  const pv = previewSizes[shape];
                  const isActive = (entry.shape || "square") === shape;
                  return (
                    <div key={shape} style={{
                      ...cardStyle,
                      borderColor: isActive ? "rgba(201,147,58,0.4)" : undefined,
                      background: isActive ? "rgba(201,147,58,0.04)" : cardStyle.background,
                    }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: isActive ? "#c9933a" : "rgba(255,255,255,0.7)", textTransform: "capitalize" }}>
                          {shape} {isActive && "(active)"}
                        </span>
                        <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{shapeSpecs[shape].label}</span>
                      </div>
                      <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                        {/* Visual preview card */}
                        <div
                          style={{
                            width: pv.w,
                            height: pv.h,
                            borderRadius: 6,
                            border: "1px solid rgba(255,255,255,0.12)",
                            background: "#faf9f6",
                            overflow: "hidden",
                            position: "relative",
                            flexShrink: 0,
                          }}
                        >
                          {entry.logo ? (
                            <img
                              src={entry.logo}
                              alt={`${shape} preview`}
                              draggable={false}
                              style={{
                                position: "absolute",
                                width: `${p.scale * 76}%`,
                                height: `${p.scale * 76}%`,
                                objectFit: "contain",
                                left: `${p.x}%`,
                                top: `${p.y}%`,
                                transform: "translate(-50%, -50%)",
                                pointerEvents: "none",
                              }}
                            />
                          ) : (
                            <span style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 10, color: "#bbb" }}>
                              No logo
                            </span>
                          )}
                        </div>
                        {/* Controls */}
                        <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, minWidth: 150 }}>
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>Scale</span>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{(p.scale * 100).toFixed(0)}%</span>
                            </div>
                            <input type="range" min="10" max="300" step="5" value={Math.round(p.scale * 100)}
                              onChange={(e) => setPlacement(shape, { scale: Number(e.target.value) / 100 })}
                              style={{ width: "100%", accentColor: "#c9933a" }}
                            />
                          </div>
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>X Position</span>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{p.x}%</span>
                            </div>
                            <input type="range" min="0" max="100" step="1" value={p.x}
                              onChange={(e) => setPlacement(shape, { x: Number(e.target.value) })}
                              style={{ width: "100%", accentColor: "#c9933a" }}
                            />
                          </div>
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.5)" }}>Y Position</span>
                              <span style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{p.y}%</span>
                            </div>
                            <input type="range" min="0" max="100" step="1" value={p.y}
                              onChange={(e) => setPlacement(shape, { y: Number(e.target.value) })}
                              style={{ width: "100%", accentColor: "#c9933a" }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setPlacement(shape, DEFAULT_PLACEMENT)}
                            style={{ alignSelf: "flex-start", fontSize: 11, color: "rgba(255,255,255,0.4)", background: "none", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 4, padding: "3px 8px", cursor: "pointer" }}
                          >
                            Reset
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Case Study */}
      {section === "case" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {(["overview", "challenge", "approach", "outcome"] as const).map((field) => (
            <div key={field}>
              <label style={labelStyle}>{field.charAt(0).toUpperCase() + field.slice(1)}</label>
              <textarea
                style={{ ...inputStyle, minHeight: 80, resize: "vertical" }}
                value={entry.case?.[field] || ""}
                onChange={(e) => set("case", { ...(entry.case || { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] }), [field]: e.target.value })}
              />
            </div>
          ))}
          <ImageUploader
            value={entry.case?.hero || ""}
            onChange={(url) => set("case", { ...(entry.case || { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] }), hero: url })}
            folder="cases"
            label="Hero Image"
          />

          {/* Gallery */}
          <div>
            <label style={labelStyle}>Gallery Images</label>
            {(entry.case?.gallery || []).map((item, i) => (
              <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 8 }}>
                <div style={{ flex: 1 }}>
                  <ImageUploader
                    value={item.src}
                    onChange={(url) => {
                      const gallery = [...(entry.case?.gallery || [])];
                      gallery[i] = { ...gallery[i], src: url };
                      set("case", { ...(entry.case || { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] }), gallery });
                    }}
                    folder="gallery"
                    maxWidth={1200}
                    label={`Image ${i + 1}`}
                  />
                </div>
                <input
                  style={{ ...inputStyle, flex: 1, marginTop: 20 }}
                  value={item.caption || ""}
                  placeholder="Caption"
                  onChange={(e) => {
                    const gallery = [...(entry.case?.gallery || [])];
                    gallery[i] = { ...gallery[i], caption: e.target.value };
                    set("case", { ...(entry.case || { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] }), gallery });
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const gallery = (entry.case?.gallery || []).filter((_, idx) => idx !== i);
                    set("case", { ...(entry.case || { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] }), gallery });
                  }}
                  style={{ padding: "4px 10px", fontSize: 14, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 6, color: "#f87171", cursor: "pointer", marginTop: 20 }}
                >
                  ×
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                const gallery = [...(entry.case?.gallery || []), { src: "", caption: "" }];
                set("case", { ...(entry.case || { overview: "", challenge: "", approach: "", outcome: "", hero: "", gallery: [] }), gallery });
              }}
              style={{ padding: "6px 14px", fontSize: 13, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 6, color: "#fff", cursor: "pointer" }}
            >
              + Add Gallery Image
            </button>
          </div>
        </div>
      )}

      {/* ── Subprojects tab ── */}
      {section === "subprojects" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", margin: 0 }}>
            Add projects, phases, or deliverables within this entry. Each subproject can have its own title, description, date range, skills, and media.
          </p>

          {subprojects.map((sp, i) => (
            <div
              key={sp.id || i}
              style={{
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 10,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Subproject {i + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeSubproject(i)}
                  style={{ padding: "4px 10px", fontSize: 12, background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 6, color: "#f87171", cursor: "pointer" }}
                >
                  Remove
                </button>
              </div>

              <div>
                <label style={labelStyle}>Title</label>
                <input
                  style={inputStyle}
                  value={sp.title}
                  placeholder="Project name..."
                  onChange={(e) => updateSubproject(i, { title: e.target.value })}
                />
              </div>

              <div>
                <label style={labelStyle}>Description</label>
                <textarea
                  style={{ ...inputStyle, minHeight: 60, resize: "vertical" }}
                  value={sp.description}
                  placeholder="What was this project about?"
                  onChange={(e) => updateSubproject(i, { description: e.target.value })}
                />
              </div>

              {/* Date range (optional) */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 }}>
                <div>
                  <label style={labelStyle}>Start Month</label>
                  <select
                    style={{ ...inputStyle, background: "#1a2035", fontSize: 13 }}
                    value={sp.startMonth || ""}
                    onChange={(e) => updateSubproject(i, { startMonth: e.target.value ? Number(e.target.value) : undefined })}
                  >
                    <option value="">—</option>
                    {MONTHS.map((m, mi) => <option key={mi} value={mi + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Start Year</label>
                  <input
                    style={{ ...inputStyle, fontSize: 13 }}
                    type="number"
                    value={sp.startYear || ""}
                    placeholder="Year"
                    onChange={(e) => updateSubproject(i, { startYear: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
                <div>
                  <label style={labelStyle}>End Month</label>
                  <select
                    style={{ ...inputStyle, background: "#1a2035", fontSize: 13 }}
                    value={sp.endMonth || ""}
                    onChange={(e) => updateSubproject(i, { endMonth: e.target.value ? Number(e.target.value) : undefined })}
                  >
                    <option value="">—</option>
                    {MONTHS.map((m, mi) => <option key={mi} value={mi + 1}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>End Year</label>
                  <input
                    style={{ ...inputStyle, fontSize: 13 }}
                    type="number"
                    value={sp.endYear || ""}
                    placeholder="Year"
                    onChange={(e) => updateSubproject(i, { endYear: e.target.value ? Number(e.target.value) : undefined })}
                  />
                </div>
              </div>

              {/* Skills subset */}
              <div>
                <label style={labelStyle}>Skills</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {settings.skills.map((s) => {
                    const active = (sp.skills || []).includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          const skills = active
                            ? (sp.skills || []).filter((id) => id !== s.id)
                            : [...(sp.skills || []), s.id];
                          updateSubproject(i, { skills });
                        }}
                        style={{
                          padding: "4px 10px",
                          fontSize: 12,
                          borderRadius: 6,
                          border: `1.5px solid ${active ? s.color : "rgba(255,255,255,0.15)"}`,
                          background: active ? s.color + "22" : "transparent",
                          color: active ? "#fff" : "rgba(255,255,255,0.5)",
                          cursor: "pointer",
                        }}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Media */}
              <div>
                <label style={labelStyle}>Media</label>
                <MediaEditor
                  items={sp.media || []}
                  onChange={(media) => updateSubproject(i, { media })}
                  folder={`subprojects/${sp.id || i}`}
                />
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addSubproject}
            style={{
              padding: "10px 18px",
              fontSize: 14,
              background: "rgba(255,255,255,0.08)",
              border: "1px dashed rgba(255,255,255,0.2)",
              borderRadius: 10,
              color: "#fff",
              cursor: "pointer",
            }}
          >
            + Add Subproject
          </button>

          {/* Entry-level media */}
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
            <label style={{ ...labelStyle, fontSize: 14, color: "rgba(255,255,255,0.7)", marginBottom: 8 }}>Entry-Level Media</label>
            <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", margin: "0 0 8px" }}>
              Media attached to the entry as a whole (not tied to a specific subproject).
            </p>
            <MediaEditor
              items={entry.media || []}
              onChange={(media) => set("media", media)}
              folder="entries"
            />
          </div>
        </div>
      )}

      {/* Save bar */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 24,
        paddingTop: 16,
        borderTop: "1px solid rgba(255,255,255,0.08)",
        position: "sticky",
        bottom: 0,
        background: "#0f1420",
        padding: "16px 0",
      }}>
        <div>
          {!isNew && onDelete && (
            <DeleteButton onConfirm={onDelete} />
          )}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onCancel} style={{ padding: "10px 20px", fontSize: 14, fontWeight: 500, background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.6)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, cursor: "pointer" }}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: "10px 24px",
              fontSize: 14,
              fontWeight: 600,
              background: saving ? "#555" : "#c9933a",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              cursor: saving ? "not-allowed" : "pointer",
            }}
          >
            {saving ? "Saving..." : isNew ? "Create" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
