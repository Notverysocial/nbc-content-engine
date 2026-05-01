import { NextRequest, NextResponse } from "next/server";
import { bumpUsage } from "@/lib/metadata-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { urls?: string[] } | null;
  if (!body || !Array.isArray(body.urls)) {
    return NextResponse.json({ ok: false, error: "Missing urls" }, { status: 400 });
  }
  const cleaned = body.urls.filter((u): u is string => typeof u === "string");
  await bumpUsage(cleaned);
  return NextResponse.json({ ok: true, count: cleaned.length });
}
