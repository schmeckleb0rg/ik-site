import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase-server";
import { settingsToDbRow, dbRowToSettings } from "@/lib/portfolio-transform";
import { validateSettings } from "@/lib/portfolio-validation";
import type { PortfolioSettings, DbSettings } from "@/lib/portfolio-types";
import { DEFAULT_ENGAGEMENT, DEFAULT_SKILLS } from "@/lib/portfolio-defaults";

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as Partial<PortfolioSettings>;
    const supabase = createServiceClient();

    // Fetch existing settings to merge partial updates
    const { data: currentRow } = await supabase
      .from("portfolio_settings")
      .select("*")
      .single();

    const current = currentRow
      ? dbRowToSettings(currentRow as DbSettings)
      : { siteName: "Ian Korer", tagline: "", engagement: DEFAULT_ENGAGEMENT, skills: DEFAULT_SKILLS, profile: { bio: "", interests: [], media: null } };

    // Merge: only override fields that were actually sent
    const full: PortfolioSettings = {
      siteName: body.siteName !== undefined ? body.siteName : current.siteName,
      tagline: body.tagline !== undefined ? body.tagline : current.tagline,
      engagement: body.engagement !== undefined ? body.engagement : current.engagement,
      skills: body.skills !== undefined ? body.skills : current.skills,
      profile: body.profile !== undefined ? body.profile : current.profile,
    };

    // Fetch existing entries for referential integrity check
    const { data: entries } = await supabase
      .from("portfolio_entries")
      .select("engagement, skills");

    const existingEntries = (entries || []).map(
      (e: { engagement: string; skills: string[] }) => ({
        engagement: e.engagement,
        skills: e.skills || [],
      })
    );

    const errors = validateSettings(full, existingEntries);
    if (errors.length) {
      return NextResponse.json({ errors }, { status: 400 });
    }

    // Save the full merged settings, not just the partial body
    const row = settingsToDbRow(full);
    const { error } = await supabase
      .from("portfolio_settings")
      .upsert(row, { onConflict: "id" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Save failed" },
      { status: 500 }
    );
  }
}
