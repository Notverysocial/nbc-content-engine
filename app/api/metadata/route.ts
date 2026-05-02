import { NextRequest, NextResponse } from "next/server";
import {
  readStore,
  upsertMetadata,
  upsertMany,
} from "@/lib/metadata-store";
import type { AssetMetadata } from "@/lib/metadata";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await readStore();
  return NextResponse.json({ ok: true, store });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as
    | { entries?: Array<Partial<AssetMetadata> & { url: string }> }
    | (Partial<AssetMetadata> & { url: string })
    | null;

  if (!body) {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if ("entries" in body && Array.isArray(body.entries)) {
    const cleaned = body.entries.filter((e) => e && typeof e.url === "string");
    if (cleaned.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No valid entries" },
        { status: 400 },
      );
    }
    const saved = await upsertMany(cleaned);
    return NextResponse.json({ ok: true, saved });
  }

  if (typeof (body as { url?: string }).url !== "string") {
    return NextResponse.json(
      { ok: false, error: "Missing url" },
      { status: 400 },
    );
  }
  const saved = await upsertMetadata(body as Partial<AssetMetadata> & { url: string });
  return NextResponse.json({ ok: true, saved });
}
