import type {
  PortfolioEntry,
  PortfolioSettings,
  DbEntry,
  DbSettings,
  CaseStudy,
  EducationProgram,
  LogoStyles,
} from "./portfolio-types";

const DEFAULT_CASE: CaseStudy = {
  overview: "",
  challenge: "",
  approach: "",
  outcome: "",
  hero: "",
  gallery: [],
};

export function dbRowToEntry(row: DbEntry): PortfolioEntry {
  const cs =
    row.case_data && typeof row.case_data === "object"
      ? row.case_data
      : DEFAULT_CASE;
  return {
    id: row.id,
    company: row.company,
    title: row.title,
    role: row.role,
    industry: row.industry || "",
    engagement: row.engagement,
    startYear: row.start_year,
    startMonth: row.start_month ?? 1,
    endYear: row.end_year ?? row.start_year,
    endMonth: row.end_month ?? 12,
    ongoing: row.ongoing,
    region: row.region || "",
    location: row.location || "",
    locationLat: row.location_lat ?? null,
    locationLng: row.location_lng ?? null,
    clients: row.clients || [],
    skills: row.skills || [],
    description: row.description || "",
    highlights: row.highlights || [],
    tools: row.tools || [],
    companySite: row.company_site || "",
    portfolioUrl: row.portfolio_url || "",
    shape: (row.shape as PortfolioEntry["shape"]) || "square",
    logo: row.logo || "",
    logoStyles: (row.logo_styles as LogoStyles) || {},
    case: {
      overview: cs.overview || "",
      challenge: cs.challenge || "",
      approach: cs.approach || "",
      outcome: cs.outcome || "",
      hero: cs.hero || "",
      gallery: Array.isArray(cs.gallery) ? cs.gallery : [],
    },
    updatedAt: row.updated_at || 0,
    programs: (row.programs as EducationProgram[]) || [],
    companyGroup: row.company_group || undefined,
    subprojects: Array.isArray(row.subprojects) ? row.subprojects : [],
    media: Array.isArray(row.media) ? row.media : [],
  };
}

export function entryToDbRow(
  entry: Partial<PortfolioEntry> & { id: string }
): Partial<DbEntry> {
  const row: Record<string, unknown> = { id: entry.id };
  if (entry.company !== undefined) row.company = entry.company;
  if (entry.title !== undefined) row.title = entry.title;
  if (entry.role !== undefined) row.role = entry.role;
  if (entry.industry !== undefined) row.industry = entry.industry;
  if (entry.engagement !== undefined) row.engagement = entry.engagement;
  if (entry.startYear !== undefined) row.start_year = entry.startYear;
  if (entry.startMonth !== undefined) row.start_month = entry.startMonth;
  if (entry.endYear !== undefined) row.end_year = entry.endYear;
  if (entry.endMonth !== undefined) row.end_month = entry.endMonth;
  if (entry.ongoing !== undefined) row.ongoing = entry.ongoing;
  if (entry.region !== undefined) row.region = entry.region;
  if (entry.location !== undefined) row.location = entry.location;
  if (entry.locationLat !== undefined) row.location_lat = entry.locationLat;
  if (entry.locationLng !== undefined) row.location_lng = entry.locationLng;
  if (entry.clients !== undefined) row.clients = entry.clients;
  if (entry.skills !== undefined) row.skills = entry.skills;
  if (entry.description !== undefined) row.description = entry.description;
  if (entry.highlights !== undefined) row.highlights = entry.highlights;
  if (entry.tools !== undefined) row.tools = entry.tools;
  if (entry.companySite !== undefined) row.company_site = entry.companySite;
  if (entry.portfolioUrl !== undefined) row.portfolio_url = entry.portfolioUrl;
  if (entry.shape !== undefined) row.shape = entry.shape;
  if (entry.logo !== undefined) row.logo = entry.logo;
  if (entry.logoStyles !== undefined) row.logo_styles = entry.logoStyles || null;
  if (entry.case !== undefined) row.case_data = entry.case;
  if (entry.programs !== undefined) row.programs = entry.programs;
  if (entry.companyGroup !== undefined) row.company_group = entry.companyGroup || null;
  if (entry.subprojects !== undefined) row.subprojects = entry.subprojects || [];
  if (entry.media !== undefined) row.media = entry.media || [];
  row.updated_at = Date.now();
  return row as Partial<DbEntry>;
}

export function dbRowToSettings(row: DbSettings): PortfolioSettings {
  return {
    siteName: row.site_name || "",
    tagline: row.tagline || "",
    engagement: Array.isArray(row.engagement) ? row.engagement : [],
    skills: Array.isArray(row.skills) ? row.skills : [],
    profile: row.profile && typeof row.profile === "object"
      ? row.profile
      : { bio: "", interests: [], media: null },
  };
}

export function settingsToDbRow(
  settings: Partial<PortfolioSettings>
): Partial<DbSettings> {
  const row: Record<string, unknown> = { id: 1 };
  if (settings.siteName !== undefined) row.site_name = settings.siteName;
  if (settings.tagline !== undefined) row.tagline = settings.tagline;
  if (settings.engagement !== undefined) row.engagement = settings.engagement;
  if (settings.skills !== undefined) row.skills = settings.skills;
  if (settings.profile !== undefined) row.profile = settings.profile;
  row.updated_at = Date.now();
  return row as Partial<DbSettings>;
}
