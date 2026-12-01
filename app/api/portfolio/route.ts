import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";
import { dbRowToEntry, dbRowToSettings } from "@/lib/portfolio-transform";
import type { DbEntry, DbSettings } from "@/lib/portfolio-types";
import { DEFAULT_ENGAGEMENT, DEFAULT_SKILLS } from "@/lib/portfolio-defaults";

export async function GET() {
  const supabase = createServiceClient();

  const [entriesResult, settingsResult] = await Promise.all([
    supabase.from("portfolio_entries").select("*"),
    supabase.from("portfolio_settings").select("*").single(),
  ]);

  if (entriesResult.error) {
    console.error("Failed to fetch entries:", entriesResult.error.message);
  }
  if (settingsResult.error && settingsResult.error.code !== "PGRST116") {
    // PGRST116 = no rows returned (expected if settings not yet created)
    console.error("Failed to fetch settings:", settingsResult.error.message);
  }

  const entries = (entriesResult.data as DbEntry[] | null || []).map(dbRowToEntry);
  const settings = settingsResult.data
    ? dbRowToSettings(settingsResult.data as DbSettings)
    : {
        siteName: "Ian Korer",
        tagline: "",
        engagement: DEFAULT_ENGAGEMENT,
        skills: DEFAULT_SKILLS,
        profile: { bio: "", interests: [], media: null },
      };

  return NextResponse.json(
    { settings, entries },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
