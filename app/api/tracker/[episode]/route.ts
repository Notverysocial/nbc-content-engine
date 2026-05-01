import { NextResponse } from "next/server";
import { buildEpisodeReport } from "@/lib/tracker";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ episode: string }> },
) {
  const { episode } = await params;
  const report = await buildEpisodeReport(episode);
  if (!report) {
    return NextResponse.json({ ok: false, error: "Unknown episode" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, report });
}
