import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { promises as fs } from "fs";
import {
  composeWithCaptions,
  type ComposeInput,
} from "@/lib/compose-with-captions";
import type { CaptionEntry, CaptionStyle } from "@/lib/captions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ComposeCaptionRequest = {
  inputs: Array<string | ComposeInput>;
  captions?: CaptionEntry[];
  output?: string;
  style?: Partial<Omit<CaptionStyle, "fontPath">>;
  fontPath?: string;
  ffmpegBinary?: string;
};

function validateCaption(c: unknown, idx: number): CaptionEntry {
  if (!c || typeof c !== "object") {
    throw new Error(`captions[${idx}] must be an object`);
  }
  const { text, startTime, endTime } = c as Record<string, unknown>;
  if (typeof text !== "string" || text.length === 0) {
    throw new Error(`captions[${idx}].text must be a non-empty string`);
  }
  if (typeof startTime !== "number" || !Number.isFinite(startTime)) {
    throw new Error(`captions[${idx}].startTime must be a finite number`);
  }
  if (typeof endTime !== "number" || !Number.isFinite(endTime)) {
    throw new Error(`captions[${idx}].endTime must be a finite number`);
  }
  if (endTime <= startTime) {
    throw new Error(`captions[${idx}]: endTime must be greater than startTime`);
  }
  return { text, startTime, endTime };
}

function normalizeInput(value: string | ComposeInput, idx: number): ComposeInput {
  if (typeof value === "string") return { path: value };
  if (value && typeof value === "object" && typeof value.path === "string") return value;
  throw new Error(`inputs[${idx}] must be a path string or { path, hasAudio? }`);
}

export async function POST(req: NextRequest) {
  let body: ComposeCaptionRequest;
  try {
    body = (await req.json()) as ComposeCaptionRequest;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }

  if (!Array.isArray(body.inputs) || body.inputs.length === 0) {
    return NextResponse.json(
      { ok: false, error: "inputs must be a non-empty array" },
      { status: 400 },
    );
  }

  let inputs: ComposeInput[];
  let captions: CaptionEntry[] = [];
  try {
    inputs = body.inputs.map(normalizeInput);
    if (Array.isArray(body.captions)) {
      captions = body.captions.map(validateCaption);
    }
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }

  for (const input of inputs) {
    if (!path.isAbsolute(input.path)) {
      return NextResponse.json(
        { ok: false, error: `inputs must be absolute paths: ${input.path}` },
        { status: 400 },
      );
    }
  }

  const outputDir = path.resolve(process.cwd(), "data", "composed");
  const output =
    body.output && path.isAbsolute(body.output)
      ? body.output
      : path.join(outputDir, `caption-${Date.now()}.mp4`);
  await fs.mkdir(path.dirname(output), { recursive: true });

  const startedAt = Date.now();
  try {
    const result = await composeWithCaptions({
      inputs,
      output,
      captions,
      style: body.style,
      fontPath: body.fontPath,
      ffmpegBinary: body.ffmpegBinary,
    });
    return NextResponse.json({
      ok: true,
      output: result.output,
      durationMs: Date.now() - startedAt,
      captionCount: captions.length,
      inputCount: inputs.length,
      ffmpegArgs: result.args,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = message.includes("not found") ? 404 : 500;
    return NextResponse.json(
      { ok: false, error: message, durationMs: Date.now() - startedAt },
      { status },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    info: "POST { inputs: string[], captions?: CaptionEntry[], output?, style?, fontPath? }",
    example: {
      inputs: ["/abs/path/clip.mp4"],
      captions: [{ text: "THE HEIR WALKS ALONE", startTime: 1.0, endTime: 4.0 }],
    },
    note: "Requires ffmpeg with libfreetype on PATH. Not available in Vercel's serverless runtime.",
  });
}
