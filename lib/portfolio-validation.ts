import type { PortfolioEntry, PortfolioSettings } from "./portfolio-types";

const CURRENT_YEAR = new Date().getFullYear();
const SHAPES = ["square", "wide", "vertical", "banner"];

export function validateEntry(
  entry: Partial<PortfolioEntry>,
  settings: PortfolioSettings
): string[] {
  const errors: string[] = [];

  const isEducation = entry.engagement === "education";
  if (!entry.company?.trim()) errors.push(isEducation ? "School is required." : "Company is required.");
  // Title and role are optional — entries can be saved as drafts
  // Description is optional — entries can be saved as drafts

  if (!entry.engagement) {
    errors.push("An engagement type must be chosen.");
  } else if (!settings.engagement.some((e) => e.id === entry.engagement)) {
    errors.push(`Engagement type "${entry.engagement}" does not exist.`);
  }

  if (entry.startYear == null || entry.startYear < 1950 || entry.startYear > CURRENT_YEAR + 1) {
    errors.push(`Start year must be between 1950 and ${CURRENT_YEAR + 1}.`);
  }

  if (entry.startMonth != null && (entry.startMonth < 1 || entry.startMonth > 12)) {
    errors.push("Start month must be between 1 and 12.");
  }
  if (entry.endMonth != null && (entry.endMonth < 1 || entry.endMonth > 12)) {
    errors.push("End month must be between 1 and 12.");
  }

  if (!entry.ongoing && entry.endYear != null && entry.startYear != null) {
    if (entry.endYear < entry.startYear) {
      errors.push("End year cannot be before start year.");
    } else if (entry.endYear === entry.startYear && entry.endMonth != null && entry.startMonth != null && entry.endMonth < entry.startMonth) {
      errors.push("End month cannot be before start month in the same year.");
    }
  }

  if (entry.skills?.length) {
    const validIds = new Set(settings.skills.map((s) => s.id));
    const invalid = entry.skills.filter((id) => !validIds.has(id));
    if (invalid.length) {
      errors.push(`Unknown skill categories: ${invalid.join(", ")}.`);
    }
  }

  if (entry.companySite && !entry.companySite.startsWith("https://")) {
    errors.push("Company site must start with https://.");
  }
  if (entry.portfolioUrl && !entry.portfolioUrl.startsWith("https://")) {
    errors.push("Portfolio URL must start with https://.");
  }

  if (entry.shape && !SHAPES.includes(entry.shape)) {
    errors.push(`Shape must be one of: ${SHAPES.join(", ")}.`);
  }

  if (entry.companyGroup && entry.companyGroup.length > 100) {
    errors.push("Company group name must be 100 characters or fewer.");
  }

  // Validate subprojects
  if (entry.subprojects?.length) {
    const validSkillIds = new Set(settings.skills.map((s) => s.id));
    entry.subprojects.forEach((sp, i) => {
      if (!sp.title?.trim()) errors.push(`Subproject ${i + 1}: title is required.`);
      if (sp.title && sp.title.length > 200) errors.push(`Subproject ${i + 1}: title must be 200 characters or fewer.`);
      if (sp.skills?.length) {
        const invalid = sp.skills.filter((id) => !validSkillIds.has(id));
        if (invalid.length) errors.push(`Subproject ${i + 1}: unknown skill categories: ${invalid.join(", ")}.`);
      }
      if (sp.media?.length) {
        sp.media.forEach((m, j) => {
          if (m.type !== 'text' && m.src && !/^(https:\/\/|\/(?!\/))/.test(m.src)) {
            errors.push(`Subproject ${i + 1}, media ${j + 1}: src must be a valid URL.`);
          }
        });
      }
    });
  }

  // Validate entry-level media
  if (entry.media?.length) {
    entry.media.forEach((m, j) => {
      if (m.type !== 'text' && m.src && !/^(https:\/\/|\/(?!\/))/.test(m.src)) {
        errors.push(`Media ${j + 1}: src must be a valid URL.`);
      }
    });
  }

  return errors;
}

export function validateSettings(
  settings: PortfolioSettings,
  existingEntries: { engagement: string; skills: string[] }[]
): string[] {
  const errors: string[] = [];

  if (!settings.engagement?.length) {
    errors.push("At least one engagement type is required.");
  }
  if (!settings.skills?.length) {
    errors.push("At least one skill category is required.");
  }

  // Check referential integrity: no entry should reference a removed category
  const engIds = new Set((settings.engagement || []).map((e) => e.id));
  const skillIds = new Set((settings.skills || []).map((s) => s.id));

  for (const entry of existingEntries) {
    if (!engIds.has(entry.engagement)) {
      const count = existingEntries.filter(
        (e) => e.engagement === entry.engagement
      ).length;
      errors.push(
        `Cannot remove engagement type "${entry.engagement}": ${count} ${count === 1 ? "entry uses" : "entries use"} it.`
      );
      break; // One error per missing type is enough
    }
  }

  const usedSkills = new Map<string, number>();
  for (const entry of existingEntries) {
    for (const sk of entry.skills) {
      if (!skillIds.has(sk)) {
        usedSkills.set(sk, (usedSkills.get(sk) || 0) + 1);
      }
    }
  }
  for (const [sk, count] of usedSkills) {
    errors.push(
      `Cannot remove skill "${sk}": ${count} ${count === 1 ? "entry uses" : "entries use"} it.`
    );
  }

  return errors;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function generateEntryId(
  company: string,
  startYear: number,
  existingIds: Set<string>
): string {
  const base = `${slugify(company)}-${startYear}`;
  if (!existingIds.has(base)) return base;
  for (let i = 2; i < 100; i++) {
    const candidate = `${base}-${i}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `${base}-${Date.now()}`;
}
