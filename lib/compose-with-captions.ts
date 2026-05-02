import { spawn } from "child_process";
import { promises as fs } from "fs";
import path from "path";
import {
  CaptionEntry,
  CaptionStyle,
  buildCaptionFilterChain,
  resolveFontPath,
} from "./captions";

export type ComposeInput = {
  path: string;
  hasAudio?: boolean;
};

export type ComposeOptions = {
  inputs: ComposeInput[];
  output: string;
  captions?: CaptionEntry[];
  style?: Partial<Omit<CaptionStyle, "fontPath">>;
  fontPath?: string;
  ffmpegBinary?: string;
  videoCodec?: string;
  audioCodec?: string;
  preset?: string;
  crf?: number;
  overwrite?: boolean;
};

export type ComposeResult = {
  output: string;
  args: string[];
  stderr: string;
};

function buildFilterComplex(
  inputs: ComposeInput[],
  captions: CaptionEntry[],
  style: CaptionStyle,
): { filter: string | null; videoLabel: string; audioLabel: string | null } {
  const drawtextChain = buildCaptionFilterChain(captions, style);
  const allHaveAudio = inputs.every((i) => i.hasAudio !== false);

  if (inputs.length === 1) {
    if (!drawtextChain) {
      return { filter: null, videoLabel: "0:v", audioLabel: allHaveAudio ? "0:a?" : null };
    }
    return {
      filter: `[0:v]${drawtextChain}[vout]`,
      videoLabel: "[vout]",
      audioLabel: allHaveAudio ? "0:a?" : null,
    };
  }

  const concatInputs = inputs
    .map((_, i) => (allHaveAudio ? `[${i}:v][${i}:a]` : `[${i}:v]`))
    .join("");
  const concatArgs = `n=${inputs.length}:v=1:a=${allHaveAudio ? 1 : 0}`;
  const concatLabels = allHaveAudio ? "[cv][ca]" : "[cv]";
  const concatStep = `${concatInputs}concat=${concatArgs}${concatLabels}`;

  if (!drawtextChain) {
    return {
      filter: concatStep,
      videoLabel: "[cv]",
      audioLabel: allHaveAudio ? "[ca]" : null,
    };
  }

  const filter = `${concatStep};[cv]${drawtextChain}[vout]`;
  return {
    filter,
    videoLabel: "[vout]",
    audioLabel: allHaveAudio ? "[ca]" : null,
  };
}

async function ensureFontExists(fontPath: string): Promise<void> {
  try {
    await fs.access(fontPath);
  } catch {
    throw new Error(
      `Caption font not found at ${fontPath}. Run "npm run captions:install-font" or set fontPath explicitly.`,
    );
  }
}

async function ensureInputsExist(inputs: ComposeInput[]): Promise<void> {
  for (const i of inputs) {
    try {
      await fs.access(i.path);
    } catch {
      throw new Error(`Input not found: ${i.path}`);
    }
  }
}

export async function composeWithCaptions(opts: ComposeOptions): Promise<ComposeResult> {
  if (opts.inputs.length === 0) throw new Error("composeWithCaptions: at least one input required");

  const fontPath = resolveFontPath(opts.fontPath);
  const captions = opts.captions ?? [];
  if (captions.length > 0) await ensureFontExists(fontPath);
  await ensureInputsExist(opts.inputs);
  await fs.mkdir(path.dirname(opts.output), { recursive: true });

  const style: CaptionStyle = { ...opts.style, fontPath };
  const { filter, videoLabel, audioLabel } = buildFilterComplex(opts.inputs, captions, style);

  const args: string[] = [];
  if (opts.overwrite ?? true) args.push("-y");
  for (const input of opts.inputs) {
    args.push("-i", input.path);
  }

  if (filter) {
    args.push("-filter_complex", filter);
    args.push("-map", videoLabel);
    if (audioLabel) args.push("-map", audioLabel);
  } else {
    args.push("-map", videoLabel);
    if (audioLabel) args.push("-map", audioLabel);
  }

  args.push("-c:v", opts.videoCodec ?? "libx264");
  args.push("-preset", opts.preset ?? "medium");
  args.push("-crf", String(opts.crf ?? 18));
  args.push("-pix_fmt", "yuv420p");
  args.push("-c:a", opts.audioCodec ?? "aac");
  args.push("-movflags", "+faststart");
  args.push(opts.output);

  const binary = opts.ffmpegBinary ?? "ffmpeg";
  return runFfmpeg(binary, args, opts.output);
}

function runFfmpeg(binary: string, args: string[], output: string): Promise<ComposeResult> {
  return new Promise((resolve, reject) => {
    const proc = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) {
        resolve({ output, args, stderr });
      } else {
        reject(
          new Error(
            `ffmpeg exited with code ${code}\n` +
              `args: ${args.join(" ")}\n` +
              `stderr tail:\n${stderr.slice(-2000)}`,
          ),
        );
      }
    });
  });
}
