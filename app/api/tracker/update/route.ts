import { NextRequest, NextResponse } from "next/server";
import { getEpisode, sceneKey } from "@/data/scenes";
import { readStatus, writeStatus, type SceneStatus, type StatusEntry } from "@/lib/tracker";

const VALID: SceneStatus[] = ["not-started", "in-runway", "hearted", "in-engine"];

type UpdateBody = {
  episode?: string;
  scene?: string;
  status?: SceneStatus;
  hearted?: boolean;
  railway_filename?: string;
  railway_url?: string;
  submitted_at?: string;
};

export async function POST(req: NextRequest) {
  let body: UpdateBody;
  try {
    body = (await req.json()) as UpdateBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const { episode, scene, status } = body;
  if (!episode || !scene || !status) {
    return NextResponse.json(
      { ok: false, error: "Missing episode, scene, or status" },
      { status: 400 },
    );
  }
  if (!VALID.includes(status)) {
    return NextResponse.json(
      { ok: false, error: `status must be one of ${VALID.join(", ")}` },
      { status: 400 },
    );
  }
  if (!getEpisode(episode)) {
    return NextResponse.json({ ok: false, error: "Unknown episode" }, { status: 404 });
  }

  const key = scene.startsWith("scene-") ? scene : sceneKey(scene);

  try {
    const map = await readStatus();
    const existing: StatusEntry = map[episode]?.[key] ?? { status: "not-started" };
    const entry: StatusEntry = {
      ...existing,
      status,
      hearted: body.hearted ?? existing.hearted ?? (status === "hearted" || status === "in-engine"),
      submitted_at: body.submitted_at ?? existing.submitted_at ?? new Date().toISOString().slice(0, 10),
    };
    if (body.railway_filename) entry.railway_filename = body.railway_filename;
    if (body.railway_url) entry.railway_url = body.railway_url;

    map[episode] = { ...(map[episode] ?? {}), [key]: entry };
    await writeStatus(map);

    return NextResponse.json({ ok: true, entry });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { ok: false, error: `Failed to persist status: ${message}` },
      { status: 500 },
    );
  }
}
