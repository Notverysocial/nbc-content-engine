import { promises as fs } from "node:fs";
import path from "node:path";
import { RAILWAY_BASE } from "@/lib/config";
import { EPISODES, getEpisode, sceneKey, type Episode, type Scene } from "@/data/scenes";

export type SceneStatus = "not-started" | "in-runway" | "hearted" | "in-engine";

export type StatusEntry = {
  status: SceneStatus;
  hearted?: boolean;
  submitted_at?: string;
  railway_filename?: string;
  railway_url?: string;
};

export type StatusMap = Record<string, Record<string, StatusEntry>>;

export type SceneRow = Scene & {
  key: string;
  status: SceneStatus;
  hearted: boolean;
  submittedAt?: string;
  railwayFilename?: string;
  railwayUrl?: string;
};

export type EpisodeReport = {
  episode: { id: string; name: string };
  scenes: SceneRow[];
  buffer: SceneRow[];
  summary: {
    total: number;
    inEngine: number;
    inRunway: number;
    hearted: number;
    notStarted: number;
    completion: number;
  };
  needsAttention: SceneRow[];
};

const STATUS_FILE = path.join(process.cwd(), "data", "runway-status.json");

export async function readStatus(): Promise<StatusMap> {
  try {
    const raw = await fs.readFile(STATUS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") return parsed as StatusMap;
    return {};
  } catch {
    return {};
  }
}

export async function writeStatus(map: StatusMap): Promise<void> {
  await fs.writeFile(STATUS_FILE, JSON.stringify(map, null, 2) + "\n", "utf8");
}

type RailwayAsset = { filename: string; url: string; size: string; uploaded: string };

export async function fetchRailwayAssets(signal?: AbortSignal): Promise<RailwayAsset[]> {
  try {
    const res = await fetch(`${RAILWAY_BASE}/assets/list`, {
      cache: "no-store",
      signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { success?: boolean; assets?: RailwayAsset[] };
    if (!data.success || !Array.isArray(data.assets)) return [];
    return data.assets;
  } catch {
    return [];
  }
}

function matchesEpisode(filename: string, patterns: string[]): boolean {
  const lower = filename.toLowerCase();
  return patterns.some((p) => lower.includes(p.toLowerCase()));
}

function extractSceneNumber(filename: string): string | null {
  const lower = filename.toLowerCase();
  const alt = lower.match(/(?:scene[-_])?alt[-_]?(\d{1,2})/);
  if (alt) return `ALT-${alt[1].padStart(2, "0")}`;
  const m = lower.match(/scene[-_]?(\d{1,2})|[-_](\d{2})(?:\D|$)/);
  if (!m) return null;
  const n = m[1] ?? m[2];
  if (!n) return null;
  return n.padStart(2, "0");
}

function findRailwayMatch(scene: Scene, episode: Episode, assets: RailwayAsset[]): RailwayAsset | null {
  for (const a of assets) {
    if (!matchesEpisode(a.filename, episode.filenamePatterns)) continue;
    const num = extractSceneNumber(a.filename);
    if (!num) continue;
    if (num.toUpperCase() === scene.number.toUpperCase()) return a;
  }
  return null;
}

function buildRow(
  scene: Scene,
  episode: Episode,
  status: StatusEntry | undefined,
  assets: RailwayAsset[],
): SceneRow {
  const key = sceneKey(scene.number);
  const railwayMatch = findRailwayMatch(scene, episode, assets);

  if (railwayMatch) {
    return {
      ...scene,
      key,
      status: "in-engine",
      hearted: true,
      submittedAt: status?.submitted_at,
      railwayFilename: railwayMatch.filename,
      railwayUrl: `${RAILWAY_BASE}${railwayMatch.url}`,
    };
  }

  if (status?.status === "in-engine" && status.railway_filename) {
    return {
      ...scene,
      key,
      status: "in-engine",
      hearted: true,
      submittedAt: status.submitted_at,
      railwayFilename: status.railway_filename,
      railwayUrl: status.railway_url,
    };
  }

  if (status?.status === "hearted" || (status?.status === "in-runway" && status.hearted)) {
    return {
      ...scene,
      key,
      status: "hearted",
      hearted: true,
      submittedAt: status.submitted_at,
    };
  }

  if (status?.status === "in-runway") {
    return {
      ...scene,
      key,
      status: "in-runway",
      hearted: !!status.hearted,
      submittedAt: status.submitted_at,
    };
  }

  return {
    ...scene,
    key,
    status: "not-started",
    hearted: false,
  };
}

export async function buildEpisodeReport(episodeId: string): Promise<EpisodeReport | null> {
  const episode = getEpisode(episodeId);
  if (!episode) return null;

  const [statusMap, assets] = await Promise.all([readStatus(), fetchRailwayAssets()]);
  const episodeStatus = statusMap[episodeId] ?? {};

  const allRows = episode.scenes.map((s) => buildRow(s, episode, episodeStatus[sceneKey(s.number)], assets));

  const scenes = allRows.filter((r) => !r.isBuffer);
  const buffer = allRows.filter((r) => !!r.isBuffer);

  const total = allRows.length;
  const inEngine = allRows.filter((r) => r.status === "in-engine").length;
  const inRunway = allRows.filter((r) => r.status === "in-runway").length;
  const hearted = allRows.filter((r) => r.status === "hearted").length;
  const notStarted = allRows.filter((r) => r.status === "not-started").length;
  const completion = total === 0 ? 0 : Math.round((inEngine / total) * 100);

  const needsAttention = allRows.filter((r) => r.status === "hearted");

  return {
    episode: { id: episode.id, name: episode.name },
    scenes,
    buffer,
    summary: { total, inEngine, inRunway, hearted, notStarted, completion },
    needsAttention,
  };
}

export function listEpisodes(): { id: string; name: string }[] {
  return EPISODES.map((e) => ({ id: e.id, name: e.name }));
}
