import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { createServiceClient } from "@/lib/supabase-server";

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const days = Math.min(parseInt(searchParams.get("days") || "30", 10) || 30, 90);

  const db = createServiceClient();
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data: rows } = await db
    .from("pageviews")
    .select("path, duration_ms, screen_width, visitor_hash, created_at")
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: true });

  const pageviews = rows || [];
  const todayStr = new Date().toISOString().slice(0, 10);

  // Today's stats
  const todayViews = pageviews.filter(
    (r: { created_at: string }) => r.created_at.slice(0, 10) === todayStr
  );
  const todayUniques = new Set(
    todayViews.map((r: { visitor_hash: string }) => r.visitor_hash)
  ).size;

  // Traffic by day
  const dailyMap = new Map<string, { views: number; uniques: Set<string> }>();
  for (const row of pageviews) {
    const day = (row as { created_at: string }).created_at.slice(0, 10);
    if (!dailyMap.has(day)) dailyMap.set(day, { views: 0, uniques: new Set() });
    const bucket = dailyMap.get(day)!;
    bucket.views++;
    bucket.uniques.add((row as { visitor_hash: string }).visitor_hash);
  }
  const trafficByDay = Array.from(dailyMap.entries())
    .map(([date, { views, uniques }]) => ({ date, views, uniques: uniques.size }))
    .sort((a, b) => a.date.localeCompare(b.date));

  // Top pages
  const pageMap = new Map<string, { views: number; totalDuration: number; durationCount: number }>();
  for (const row of pageviews) {
    const r = row as { path: string; duration_ms: number | null };
    if (!pageMap.has(r.path)) pageMap.set(r.path, { views: 0, totalDuration: 0, durationCount: 0 });
    const p = pageMap.get(r.path)!;
    p.views++;
    if (r.duration_ms && r.duration_ms > 0) {
      p.totalDuration += r.duration_ms;
      p.durationCount++;
    }
  }
  const topPages = Array.from(pageMap.entries())
    .map(([path, { views, totalDuration, durationCount }]) => ({
      path,
      views,
      totalDuration,
      avgDuration: durationCount > 0 ? Math.round(totalDuration / durationCount) : 0,
    }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  // Device breakdown
  let mobile = 0, tablet = 0, desktop = 0;
  for (const row of pageviews) {
    const sw = (row as { screen_width: number | null }).screen_width;
    if (!sw) continue;
    if (sw < 768) mobile++;
    else if (sw < 1024) tablet++;
    else desktop++;
  }

  return NextResponse.json({
    todayViews: todayViews.length,
    todayUniques,
    totalViews: pageviews.length,
    trafficByDay,
    topPages,
    devices: { mobile, tablet, desktop },
    days,
  });
}
