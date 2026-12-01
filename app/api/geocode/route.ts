import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q");
  if (!q || q.length < 2) {
    return NextResponse.json([]);
  }

  const featuretype = req.nextUrl.searchParams.get("featuretype") || "";
  const limit = req.nextUrl.searchParams.get("limit") || "8";

  const params = new URLSearchParams({
    format: "json",
    q,
    limit,
    addressdetails: "1",
  });
  if (featuretype) params.set("featuretype", featuretype);

  const url = `https://nominatim.openstreetmap.org/search?${params}`;
  const res = await fetch(url, {
    headers: {
      "Accept-Language": "en",
      "User-Agent": "IKPersonalSite/1.0 (portfolio site geocoding)",
    },
  });

  if (!res.ok) {
    return NextResponse.json([], { status: res.status });
  }

  const data = await res.json();
  return NextResponse.json(data);
}
