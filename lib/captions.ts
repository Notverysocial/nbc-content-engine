import path from "path";

export type CaptionEntry = {
  text: string;
  startTime: number;
  endTime: number;
};

export type CaptionStyle = {
  fontPath: string;
  fontSize?: number;
  textColor?: string;
  borderColor?: string;
  borderWidth?: number;
  shadowColor?: string;
  shadowX?: number;
  shadowY?: number;
  boxColor?: string;
  boxBorderWidth?: number;
  fadeDuration?: number;
  xExpr?: string;
  yExpr?: string;
};

export const DEFAULT_FONT_PATH = path.resolve(
  process.cwd(),
  "assets",
  "fonts",
  "DejaVuSansCondensed-Bold.ttf",
);

export const FALLBACK_FONT_PATH = path.resolve(
  process.cwd(),
  "assets",
  "fonts",
  "BarlowCondensed-Bold.ttf",
);

export const DEFAULT_CAPTION_STYLE = {
  fontSize: 44,
  textColor: "0xF2C879",
  borderColor: "black",
  borderWidth: 2,
  shadowColor: "black",
  shadowX: 0,
  shadowY: 2,
  boxColor: "0x0a0510@0.65",
  boxBorderWidth: 28,
  fadeDuration: 0.4,
  xExpr: "(w-text_w)/2",
  yExpr: "h-h/6-text_h/2",
} as const;

function f(n: number): string {
  return Number.isInteger(n) ? n.toFixed(1) : n.toFixed(3).replace(/0+$/, "").replace(/\.$/, ".0");
}

function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/:/g, "\\:")
    .replace(/%/g, "\\%")
    .replace(/,/g, "\\,")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/;/g, "\\;");
}

function escapeFontPath(p: string): string {
  return p.replace(/\\/g, "/").replace(/:/g, "\\:");
}

function buildAlphaExpr(start: number, end: number, fade: number): string {
  const duration = end - start;
  const usableFade = Math.min(fade, duration / 2);
  const fadeInEnd = start + usableFade;
  const fadeOutStart = end - usableFade;
  if (usableFade <= 0) return "1";
  return [
    `if(lt(t,${f(fadeInEnd)})`,
    `(t-${f(start)})/${f(usableFade)}`,
    `if(gt(t,${f(fadeOutStart)})`,
    `(${f(end)}-t)/${f(usableFade)}`,
    `1))`,
  ].join(",");
}

export function buildDrawtextFilter(
  caption: CaptionEntry,
  style: CaptionStyle,
): string {
  if (!Number.isFinite(caption.startTime) || !Number.isFinite(caption.endTime)) {
    throw new Error(`Caption times must be finite numbers: ${JSON.stringify(caption)}`);
  }
  if (caption.endTime <= caption.startTime) {
    throw new Error(
      `Caption endTime (${caption.endTime}) must be greater than startTime (${caption.startTime})`,
    );
  }
  if (!style.fontPath) throw new Error("CaptionStyle.fontPath is required");

  const s = { ...DEFAULT_CAPTION_STYLE, ...style };
  const alpha = buildAlphaExpr(caption.startTime, caption.endTime, s.fadeDuration);

  const params: Record<string, string> = {
    fontfile: `'${escapeFontPath(s.fontPath)}'`,
    text: `'${escapeText(caption.text)}'`,
    fontcolor: s.textColor,
    fontsize: String(s.fontSize),
    bordercolor: s.borderColor,
    borderw: String(s.borderWidth),
    shadowcolor: s.shadowColor,
    shadowx: String(s.shadowX),
    shadowy: String(s.shadowY),
    box: "1",
    boxcolor: s.boxColor,
    boxborderw: String(s.boxBorderWidth),
    x: s.xExpr,
    y: s.yExpr,
    alpha: `'${alpha}'`,
    enable: `'between(t,${f(caption.startTime)},${f(caption.endTime)})'`,
  };

  const body = Object.entries(params)
    .map(([k, v]) => `${k}=${v}`)
    .join(":");

  return `drawtext=${body}`;
}

export function buildCaptionFilterChain(
  captions: CaptionEntry[],
  style: CaptionStyle,
): string {
  if (captions.length === 0) return "";
  return captions.map((c) => buildDrawtextFilter(c, style)).join(",");
}

import { existsSync } from "fs";

export function resolveFontPath(override?: string): string {
  if (override && override.length > 0) return override;
  if (existsSync(DEFAULT_FONT_PATH)) return DEFAULT_FONT_PATH;
  return FALLBACK_FONT_PATH;
}
