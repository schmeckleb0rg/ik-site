import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase-server";
import { dbRowToEntry, dbRowToSettings } from "@/lib/portfolio-transform";
import type { DbEntry, DbSettings } from "@/lib/portfolio-types";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createServiceClient();
    const [entriesResult, settingsResult] = await Promise.all([
      supabase.from("portfolio_entries").select("*"),
      supabase.from("portfolio_settings").select("*").single(),
    ]);

    const entries = ((entriesResult.data as DbEntry[] | null) || []).map(
      dbRowToEntry
    );
    const settings = settingsResult.data
      ? dbRowToSettings(settingsResult.data as DbSettings)
      : null;

    const payload = JSON.stringify({ settings, entries }, null, 2);

    return new NextResponse(payload, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="portfolio-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
