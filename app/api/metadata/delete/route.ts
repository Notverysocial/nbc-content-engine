import { NextRequest, NextResponse } from "next/server";
import { deleteMetadata } from "@/lib/metadata-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { url?: string } | null;
  if (!body || typeof body.url !== "string") {
    return NextResponse.json({ ok: false, error: "Missing url" }, { status: 400 });
  }
  const deleted = await deleteMetadata(body.url);
  return NextResponse.json({ ok: true, deleted });
}
