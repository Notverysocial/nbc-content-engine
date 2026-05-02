import { NextRequest, NextResponse } from "next/server";
import { linkSimilar } from "@/lib/metadata-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as
    | { url?: string; filename?: string }
    | null;
  if (!body || typeof body.url !== "string" || typeof body.filename !== "string") {
    return NextResponse.json(
      { ok: false, error: "Missing url or filename" },
      { status: 400 },
    );
  }
  const similar = await linkSimilar({ url: body.url, filename: body.filename });
  return NextResponse.json({ ok: true, similar });
}
