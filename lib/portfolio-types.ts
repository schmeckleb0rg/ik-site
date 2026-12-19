export interface CaseStudy {
  overview: string;
  challenge: string;
  approach: string;
  outcome: string;
  hero: string;
  gallery: { src: string; caption: string }[];
}

export interface LogoPlacement {
  scale: number;  // 0.1–3, default 1
  x: number;      // 0–100 (percentage from left), default 50
  y: number;      // 0–100 (percentage from top), default 50
}

export type LogoStyles = Partial<Record<"square" | "wide" | "vertical" | "banner", LogoPlacement>>;

export interface MediaItem {
  id: string;
  type: 'image' | 'video' | 'file' | 'embed' | 'text';
  src: string;
  caption?: string;
  thumbnail?: string;
  mimeType?: string;
}

export interface Subproject {
  id: string;
  title: string;
  description: string;
  media: MediaItem[];
  skills?: string[];
  startMonth?: number;
  startYear?: number;
  endMonth?: number;
  endYear?: number;
}

export interface EducationProgram {
  subSchool: string;
  majors: string[];
  minors: string[];
  image?: string;
}

export interface PortfolioEntry {
  id: string;
  company: string;
  title: string;
  role: string;
  industry: string;
  engagement: string;
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  ongoing: boolean;
  region: string;
  location: string;
  locationLat: number | null;
  locationLng: number | null;
  clients: string[];
  skills: string[];
  description: string;
  highlights: string[];
  tools: string[];
  companySite: string;
  portfolioUrl: string;
  shape: "square" | "wide" | "vertical" | "banner";
  logo: string;
  logoStyles: LogoStyles;
  case: CaseStudy;
  updatedAt: number;
  // Education-specific: School → Subschool(s) → Majors/Minors
  programs: EducationProgram[];
  // Group multiple roles at the same company
  companyGroup?: string;
  // Subprojects and media
  subprojects: Subproject[];
  media: MediaItem[];
}

export interface EngagementType {
  id: string;
  name: string;
  color: string;
  desc: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  short: string;
  color: string;
  desc: string;
}

export interface ProfileMedia {
  type: "image" | "video";
  src: string;
  poster?: string;
  alt: string;
  focus?: string;
}

export interface ProfileInterest {
  name: string;
  note?: string;
}

export interface Profile {
  bio: string;
  interests: ProfileInterest[];
  media: ProfileMedia | null;
}

export interface PortfolioSettings {
  siteName: string;
  tagline: string;
  engagement: EngagementType[];
  skills: SkillCategory[];
  profile: Profile;
}

export interface PortfolioData {
  settings: PortfolioSettings;
  entries: PortfolioEntry[];
}

// Database row shapes (snake_case)
export interface DbEntry {
  id: string;
  company: string;
  title: string;
  role: string;
  industry: string;
  engagement: string;
  start_year: number;
  start_month: number | null;
  end_year: number | null;
  end_month: number | null;
  ongoing: boolean;
  region: string;
  location: string;
  location_lat: number | null;
  location_lng: number | null;
  clients: string[];
  skills: string[];
  description: string;
  highlights: string[];
  tools: string[];
  company_site: string;
  portfolio_url: string;
  shape: string;
  logo: string;
  logo_styles: LogoStyles | null;
  case_data: CaseStudy;
  updated_at: number;
  programs: EducationProgram[] | null;
  company_group: string | null;
  subprojects: Subproject[] | null;
  media: MediaItem[] | null;
}

export interface DbSettings {
  id: number;
  site_name: string;
  tagline: string;
  engagement: EngagementType[];
  skills: SkillCategory[];
  profile: Profile;
  updated_at: number;
}
