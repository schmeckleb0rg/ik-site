import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase-server";
import { entryToDbRow, dbRowToSettings } from "@/lib/portfolio-transform";
import { validateEntry, generateEntryId } from "@/lib/portfolio-validation";
import type { DbSettings, PortfolioEntry } from "@/lib/portfolio-types";
import { DEFAULT_ENGAGEMENT, DEFAULT_SKILLS } from "@/lib/portfolio-defaults";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = (await req.json()) as Partial<PortfolioEntry>;
    const supabase = createServiceClient();

    // Fetch settings for validation
    const { data: settingsRow } = await supabase
      .from("portfolio_settings")
      .select("*")
      .single();
    const settings = settingsRow
      ? dbRowToSettings(settingsRow as DbSettings)
      : { siteName: "Ian Korer", tagline: "", engagement: DEFAULT_ENGAGEMENT, skills: DEFAULT_SKILLS, profile: { bio: "", interests: [], media: null } };

    const errors = validateEntry(body, settings);
    if (errors.length) {
      return NextResponse.json({ errors }, { status: 400 });
    }

    // Determine the actual id
    let entryId = id;
    if (id === "_new") {
      const { data: existing } = await supabase
        .from("portfolio_entries")
        .select("id");
      const existingIds = new Set(
        (existing || []).map((e: { id: string }) => e.id)
      );
      entryId = generateEntryId(
        body.company || "",
        body.startYear || new Date().getFullYear(),
        existingIds
      );
    }

    const row = entryToDbRow({ ...body, id: entryId });

    const { error } = await supabase
      .from("portfolio_entries")
      .upsert(row, { onConflict: "id" });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ id: entryId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Save failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const supabase = createServiceClient();
    const { error } = await supabase
      .from("portfolio_entries")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
