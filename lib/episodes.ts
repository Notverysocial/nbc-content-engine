// Phase 2: Replace with ClickUp API calls to Episode Pipeline folder.
// Each episode is a List, each scene is a Task.
// Status maps: to do → not-started, in progress → submitted,
// review → rendered/hearted, complete → composed.
//
// To swap in live data, replace `getEpisodes()` with a fetch against the
// ClickUp API and map the response into the Episode shape below. The
// dashboard consumes this module through `getEpisodes()` only — no other
// code needs to change.

export type SceneStatus =
  | "not-started"
  | "submitted"
  | "rendered"
  | "hearted"
  | "composed";

export type EpisodeStatus =
  | "shipped"
  | "in-production"
  | "needs-renders"
  | "not-started";

export type Scene = {
  number: string;
  name: string;
  status: SceneStatus;
};

export type Episode = {
  id: string;
  name: string;
  songTitle: string;
  unitLabel: string;
  totalScenes: number;
  rendered: number;
  hearted: number;
  submitted: number;
  remaining: number;
  status: EpisodeStatus;
  note?: string;
  scenes: Scene[];
};

function seq(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    `${prefix}${String(i + 1).padStart(2, "0")}`
  );
}

function buildScenes(
  prefix: string,
  total: number,
  fillStatus: SceneStatus
): Scene[] {
  return seq(prefix, total).map((n) => ({
    number: n,
    name: `${prefix.toUpperCase()} ${n.replace(prefix, "")}`,
    status: fillStatus,
  }));
}

function patchScenes(
  scenes: Scene[],
  ranges: { from: number; to: number; status: SceneStatus }[]
): Scene[] {
  const out = [...scenes];
  for (const { from, to, status } of ranges) {
    for (let i = from - 1; i < to && i < out.length; i++) {
      out[i] = { ...out[i], status };
    }
  }
  return out;
}

const inheritanceScenes = buildScenes("beat-", 22, "composed");

const jadePilotBase = buildScenes("scene-", 17, "rendered");
const jadePilotScenes = patchScenes(jadePilotBase, [
  { from: 1, to: 13, status: "hearted" },
]);

const pizzaBoyBase = buildScenes("scene-", 20, "not-started");
const pizzaBoyScenes = patchScenes(pizzaBoyBase, [
  { from: 1, to: 12, status: "submitted" },
]);

const convenienceStoreScenes = buildScenes("act-", 6, "not-started");

const EPISODES: Episode[] = [
  {
    id: "inheritance-pt2",
    name: "The Inheritance — Part II",
    songTitle: "Climax",
    unitLabel: "beats",
    totalScenes: 22,
    rendered: 22,
    hearted: 22,
    submitted: 22,
    remaining: 0,
    status: "shipped",
    note: "Locked, animated, composed, posted.",
    scenes: inheritanceScenes,
  },
  {
    id: "jade-pilot",
    name: "Jade Pilot — The Yield",
    songTitle: "Chrome Doctrine",
    unitLabel: "scenes",
    totalScenes: 17,
    rendered: 17,
    hearted: 13,
    submitted: 17,
    remaining: 4,
    status: "in-production",
    note: "13 of 17 hearted. 4 awaiting heart decision.",
    scenes: jadePilotScenes,
  },
  {
    id: "pizza-boy-plot-twist",
    name: "Pizza Boy — Plot Twist",
    songTitle: "Plot Twist",
    unitLabel: "scenes",
    totalScenes: 20,
    rendered: 12,
    hearted: 0,
    submitted: 12,
    remaining: 8,
    status: "in-production",
    note: "12 of 20 submitted to Seedance. 8 still to send.",
    scenes: pizzaBoyScenes,
  },
  {
    id: "convenience-store",
    name: "Convenience Store",
    songTitle: "TBD",
    unitLabel: "acts",
    totalScenes: 6,
    rendered: 0,
    hearted: 0,
    submitted: 0,
    remaining: 6,
    status: "needs-renders",
    note: "Story locked. No renders submitted yet.",
    scenes: convenienceStoreScenes,
  },
];

export async function getEpisodes(): Promise<Episode[]> {
  return EPISODES;
}

export async function getEpisode(id: string): Promise<Episode | undefined> {
  return EPISODES.find((e) => e.id === id);
}

export type DashboardSummary = {
  totalEpisodes: number;
  totalScenes: number;
  totalRendered: number;
  totalRemaining: number;
};

export function summarize(episodes: Episode[]): DashboardSummary {
  return {
    totalEpisodes: episodes.length,
    totalScenes: episodes.reduce((s, e) => s + e.totalScenes, 0),
    totalRendered: episodes.reduce((s, e) => s + e.rendered, 0),
    totalRemaining: episodes.reduce((s, e) => s + e.remaining, 0),
  };
}
