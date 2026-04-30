export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes >= 1024 ** 3) return (bytes / 1024 ** 3).toFixed(1) + " GB";
  if (bytes >= 1024 ** 2) return (bytes / 1024 ** 2).toFixed(1) + " MB";
  if (bytes >= 1024) return (bytes / 1024).toFixed(1) + " KB";
  return bytes + " B";
}

export function parseSizeString(s: string | undefined): number {
  if (!s) return 0;
  const m = s.match(/([\d.]+)\s*(KB|MB|GB|B)/i);
  if (!m) return 0;
  const val = parseFloat(m[1]);
  const unit = m[2].toUpperCase();
  if (unit === "GB") return val * 1024 ** 3;
  if (unit === "MB") return val * 1024 ** 2;
  if (unit === "KB") return val * 1024;
  return val;
}

export function getAssetType(name: string): "video" | "audio" | "other" {
  if (/\.(mp4|mov|webm|mkv)$/i.test(name)) return "video";
  if (/\.(mp3|wav|flac|aac|ogg|m4a)$/i.test(name)) return "audio";
  return "other";
}

export function formatDate(d: Date): string {
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
