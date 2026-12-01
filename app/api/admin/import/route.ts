import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase-server";
import { entryToDbRow, settingsToDbRow, dbRowToSettings } from "@/lib/portfolio-transform";
import { validateEntry } from "@/lib/portfolio-validation";
import type { PortfolioEntry, PortfolioSettings, DbSettings } from "@/lib/portfolio-types";
import { DEFAULT_ENGAGEMENT, DEFAULT_SKILLS } from "@/lib/portfolio-defaults";

export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { settings, entries } = (await req.json()) as {
      settings?: PortfolioSettings;
      entries?: PortfolioEntry[];
    };

    const supabase = createServiceClient();

    // Import settings first (needed for entry validation)
    if (settings) {
      const row = settingsToDbRow(settings);
      const { error } = await supabase
        .from("portfolio_settings")
        .upsert(row, { onConflict: "id" });
      if (error) {
        return NextResponse.json(
          { error: `Settings import failed: ${error.message}` },
          { status: 500 }
        );
      }
    }

    if (entries && entries.length) {
      // Fetch current settings for validation
      const { data: settingsRow } = await supabase
        .from("portfolio_settings")
        .select("*")
        .single();
      const currentSettings = settingsRow
        ? dbRowToSettings(settingsRow as DbSettings)
        : { siteName: "Ian Korer", tagline: "", engagement: DEFAULT_ENGAGEMENT, skills: DEFAULT_SKILLS, profile: { bio: "", interests: [], media: null } };

      const allErrors: string[] = [];
      const rows = [];

      for (const entry of entries) {
        const errors = validateEntry(entry, currentSettings);
        if (errors.length) {
          allErrors.push(`${entry.id || entry.company}: ${errors.join("; ")}`);
          continue;
        }
        rows.push(entryToDbRow({ ...entry, id: entry.id }));
      }

      if (allErrors.length) {
        return NextResponse.json({ errors: allErrors }, { status: 400 });
      }

      const { error } = await supabase
        .from("portfolio_entries")
        .upsert(rows, { onConflict: "id" });

      if (error) {
        return NextResponse.json(
          { error: `Entries import failed: ${error.message}` },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      imported: entries?.length || 0,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Import failed" },
      { status: 500 }
    );
  }
}
