export type Camera =
  | "close-up"
  | "medium"
  | "wide"
  | "aerial"
  | "POV"
  | "tracking"
  | "over-shoulder"
  | "two-shot";

export type TimeOfDay = "night" | "day" | "dusk" | "dawn" | "neon-lit";

export type NarrativeRole =
  | "establishing"
  | "rising-action"
  | "climax"
  | "transition"
  | "reaction"
  | "denouement";

export type AssetMetadata = {
  url: string;
  filename: string;
  character: string[];
  location: string;
  action: string[];
  mood: string[];
  camera: Camera | "";
  timeOfDay: TimeOfDay | "";
  narrativeRole: NarrativeRole | "";
  episode: string;
  scene: string;
  beat: string;
  usageCount: number;
  similarTo: string[];
  notes: string;
  updatedAt: string;
};

export type MetadataStore = Record<string, AssetMetadata>;

export const CAMERA_OPTIONS: Camera[] = [
  "close-up",
  "medium",
  "wide",
  "aerial",
  "POV",
  "tracking",
  "over-shoulder",
  "two-shot",
];

export const TIME_OF_DAY_OPTIONS: TimeOfDay[] = [
  "night",
  "day",
  "dusk",
  "dawn",
  "neon-lit",
];

export const NARRATIVE_ROLE_OPTIONS: NarrativeRole[] = [
  "establishing",
  "rising-action",
  "climax",
  "transition",
  "reaction",
  "denouement",
];

export const CHARACTER_SUGGESTIONS = [
  "Heir of Vale",
  "Nadia Cross",
  "System Lord Edric Vale",
  "Vervain Companion",
  "House Guard",
  "Crowd",
];

export const LOCATION_SUGGESTIONS = [
  "Plaza",
  "Low-Grav Promenade",
  "Catalytic Spire",
  "Upper Hab-Domes",
  "Chroma Colony",
  "House Vale",
  "House Kalyx",
  "Throne Room",
  "Spaceport",
];

export const ACTION_SUGGESTIONS = [
  "walking",
  "running",
  "fighting",
  "talking",
  "standing",
  "sitting",
  "looking",
  "reacting",
  "arriving",
  "leaving",
];

export const MOOD_SUGGESTIONS = [
  "tense",
  "peaceful",
  "dramatic",
  "mysterious",
  "melancholic",
  "triumphant",
  "ominous",
  "playful",
  "regal",
];

export function emptyMetadata(url: string, filename: string): AssetMetadata {
  return {
    url,
    filename,
    character: [],
    location: "",
    action: [],
    mood: [],
    camera: "",
    timeOfDay: "",
    narrativeRole: "",
    episode: "",
    scene: "",
    beat: "",
    usageCount: 0,
    similarTo: [],
    notes: "",
    updatedAt: new Date().toISOString(),
  };
}

const FILENAME_HINTS: Array<{
  re: RegExp;
  apply: (m: AssetMetadata, match: RegExpMatchArray) => void;
}> = [
  {
    re: /\b(plaza)\b/i,
    apply: (m) => {
      if (!m.location) m.location = "Plaza";
    },
  },
  {
    re: /\b(promenade|lowgrav|low[-_ ]?grav)\b/i,
    apply: (m) => {
      if (!m.location) m.location = "Low-Grav Promenade";
    },
  },
  {
    re: /\b(spire|catalytic)\b/i,
    apply: (m) => {
      if (!m.location) m.location = "Catalytic Spire";
    },
  },
  {
    re: /\b(habdome|hab[-_ ]?dome|hab[-_ ]?domes|upper[-_ ]?hab)\b/i,
    apply: (m) => {
      if (!m.location) m.location = "Upper Hab-Domes";
    },
  },
  {
    re: /\b(throne)\b/i,
    apply: (m) => {
      if (!m.location) m.location = "Throne Room";
    },
  },
  {
    re: /\b(spaceport|port)\b/i,
    apply: (m) => {
      if (!m.location) m.location = "Spaceport";
    },
  },
  {
    re: /\b(nadia|cross)\b/i,
    apply: (m) => addOnce(m.character, "Nadia Cross"),
  },
  {
    re: /\b(heir|vale(?!ric))\b/i,
    apply: (m) => addOnce(m.character, "Heir of Vale"),
  },
  {
    re: /\b(edric)\b/i,
    apply: (m) => addOnce(m.character, "System Lord Edric Vale"),
  },
  {
    re: /\b(vervain)\b/i,
    apply: (m) => addOnce(m.character, "Vervain Companion"),
  },
  {
    re: /\b(guard|guards)\b/i,
    apply: (m) => addOnce(m.character, "House Guard"),
  },
  {
    re: /\b(walk|walking)\b/i,
    apply: (m) => addOnce(m.action, "walking"),
  },
  {
    re: /\b(run|running|chase)\b/i,
    apply: (m) => addOnce(m.action, "running"),
  },
  {
    re: /\b(fight|fighting|combat|duel)\b/i,
    apply: (m) => addOnce(m.action, "fighting"),
  },
  {
    re: /\b(talk|talking|dialogue|speak)\b/i,
    apply: (m) => addOnce(m.action, "talking"),
  },
  {
    re: /\b(stand|standing)\b/i,
    apply: (m) => addOnce(m.action, "standing"),
  },
  {
    re: /\b(close[-_ ]?up|cu)\b/i,
    apply: (m) => {
      if (!m.camera) m.camera = "close-up";
    },
  },
  {
    re: /\b(wide|ws|establishing[-_ ]?shot)\b/i,
    apply: (m) => {
      if (!m.camera) m.camera = "wide";
    },
  },
  {
    re: /\b(medium|ms)\b/i,
    apply: (m) => {
      if (!m.camera) m.camera = "medium";
    },
  },
  {
    re: /\b(aerial|drone|crane)\b/i,
    apply: (m) => {
      if (!m.camera) m.camera = "aerial";
    },
  },
  {
    re: /\b(pov)\b/i,
    apply: (m) => {
      if (!m.camera) m.camera = "POV";
    },
  },
  {
    re: /\b(tracking|dolly)\b/i,
    apply: (m) => {
      if (!m.camera) m.camera = "tracking";
    },
  },
  {
    re: /\b(night|noir|nighttime)\b/i,
    apply: (m) => {
      if (!m.timeOfDay) m.timeOfDay = "night";
    },
  },
  {
    re: /\b(neon|neonlit|neon[-_ ]?lit)\b/i,
    apply: (m) => {
      if (!m.timeOfDay) m.timeOfDay = "neon-lit";
    },
  },
  {
    re: /\b(dusk|sunset)\b/i,
    apply: (m) => {
      if (!m.timeOfDay) m.timeOfDay = "dusk";
    },
  },
  {
    re: /\b(dawn|sunrise)\b/i,
    apply: (m) => {
      if (!m.timeOfDay) m.timeOfDay = "dawn";
    },
  },
  {
    re: /\b(day|daytime)\b/i,
    apply: (m) => {
      if (!m.timeOfDay) m.timeOfDay = "day";
    },
  },
  {
    re: /\b(tense|tension)\b/i,
    apply: (m) => addOnce(m.mood, "tense"),
  },
  {
    re: /\b(peaceful|calm|serene)\b/i,
    apply: (m) => addOnce(m.mood, "peaceful"),
  },
  {
    re: /\b(dramatic|intense)\b/i,
    apply: (m) => addOnce(m.mood, "dramatic"),
  },
  {
    re: /\b(mysterious|cryptic)\b/i,
    apply: (m) => addOnce(m.mood, "mysterious"),
  },
  {
    re: /\b(melancholy|melancholic|sad)\b/i,
    apply: (m) => addOnce(m.mood, "melancholic"),
  },
  {
    re: /\b(climax|drop|peak)\b/i,
    apply: (m) => {
      if (!m.narrativeRole) m.narrativeRole = "climax";
    },
  },
  {
    re: /\b(establish|establishing|estab)\b/i,
    apply: (m) => {
      if (!m.narrativeRole) m.narrativeRole = "establishing";
    },
  },
  {
    re: /\b(transition|trans)\b/i,
    apply: (m) => {
      if (!m.narrativeRole) m.narrativeRole = "transition";
    },
  },
  {
    re: /\b(react|reaction)\b/i,
    apply: (m) => {
      if (!m.narrativeRole) m.narrativeRole = "reaction";
    },
  },
];

const NUMBERED: Array<{
  re: RegExp;
  field: "episode" | "scene" | "beat";
}> = [
  { re: /\bep(?:isode)?[-_ ]?(\d{1,3})\b/i, field: "episode" },
  { re: /\bs(?:cene)?[-_ ]?(\d{1,3})\b/i, field: "scene" },
  { re: /\bbeat[-_ ]?(\d{1,3})\b/i, field: "beat" },
  { re: /\bb(\d{2,3})\b/i, field: "beat" },
];

function addOnce(arr: string[], value: string) {
  if (!arr.includes(value)) arr.push(value);
}

export function suggestFromFilename(
  filename: string,
  base?: AssetMetadata,
): AssetMetadata {
  const next = base
    ? { ...base, character: [...base.character], action: [...base.action], mood: [...base.mood] }
    : emptyMetadata("", filename);
  if (!base) next.filename = filename;

  const stem = filename.replace(/\.[^.]+$/, "");
  for (const hint of FILENAME_HINTS) {
    const match = stem.match(hint.re);
    if (match) hint.apply(next, match);
  }
  for (const { re, field } of NUMBERED) {
    const match = stem.match(re);
    if (match && !next[field]) next[field] = String(parseInt(match[1], 10));
  }
  return next;
}

export function fingerprint(filename: string): string {
  return filename
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/_[a-f0-9]{6,}$/i, "")
    .replace(/[-_v]\d+$/i, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function findSimilar(
  target: { url: string; filename: string; metadata?: Partial<AssetMetadata> },
  store: MetadataStore,
): string[] {
  const targetFp = fingerprint(target.filename);
  const targetMeta = target.metadata;
  const similar: string[] = [];

  for (const [url, meta] of Object.entries(store)) {
    if (url === target.url) continue;

    const otherFp = fingerprint(meta.filename);
    let matched = false;

    if (targetFp && targetFp === otherFp) matched = true;

    if (
      !matched &&
      targetMeta?.scene &&
      targetMeta?.beat &&
      meta.scene === targetMeta.scene &&
      meta.beat === targetMeta.beat
    ) {
      matched = true;
    }

    if (
      !matched &&
      targetFp &&
      otherFp &&
      tokenOverlap(targetFp, otherFp) >= 0.7
    ) {
      matched = true;
    }

    if (matched) similar.push(url);
  }
  return similar;
}

function tokenOverlap(a: string, b: string): number {
  const ta = new Set(a.split(" ").filter(Boolean));
  const tb = new Set(b.split(" ").filter(Boolean));
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared++;
  return shared / Math.max(ta.size, tb.size);
}

export type DiversityFlag = {
  index: number;
  url: string;
  kind: "repeat-character" | "repeat-location" | "repeat-camera" | "overused";
  message: string;
};

export type DiversityReport = {
  score: number;
  flags: DiversityFlag[];
  uniqueCharacters: number;
  uniqueLocations: number;
  uniqueCameras: number;
};

export function scoreDiversity(sequence: AssetMetadata[]): DiversityReport {
  const flags: DiversityFlag[] = [];
  const characters = new Set<string>();
  const locations = new Set<string>();
  const cameras = new Set<string>();

  for (let i = 0; i < sequence.length; i++) {
    const cur = sequence[i];
    cur.character.forEach((c) => characters.add(c));
    if (cur.location) locations.add(cur.location);
    if (cur.camera) cameras.add(cur.camera);

    if (cur.usageCount > 2) {
      flags.push({
        index: i,
        url: cur.url,
        kind: "overused",
        message: `Used ${cur.usageCount} times across episodes`,
      });
    }

    if (i === 0) continue;
    const prev = sequence[i - 1];

    const sharedChars = cur.character.filter((c) => prev.character.includes(c));
    if (
      sharedChars.length > 0 &&
      cur.character.length > 0 &&
      prev.character.length > 0 &&
      sharedChars.length === cur.character.length
    ) {
      flags.push({
        index: i,
        url: cur.url,
        kind: "repeat-character",
        message: `Same character(s) as previous: ${sharedChars.join(", ")}`,
      });
    }
    if (cur.location && cur.location === prev.location) {
      flags.push({
        index: i,
        url: cur.url,
        kind: "repeat-location",
        message: `Same location as previous: ${cur.location}`,
      });
    }
    if (cur.camera && cur.camera === prev.camera) {
      flags.push({
        index: i,
        url: cur.url,
        kind: "repeat-camera",
        message: `Same camera angle as previous: ${cur.camera}`,
      });
    }
  }

  const n = Math.max(sequence.length, 1);
  const charScore = Math.min(characters.size / n, 1) * 30;
  const locScore = Math.min(locations.size / n, 1) * 30;
  const camScore = Math.min(cameras.size / n, 1) * 25;
  const flagPenalty = Math.min(flags.length * 3, 15);
  const score = Math.max(
    0,
    Math.round(charScore + locScore + camScore + 15 - flagPenalty),
  );

  return {
    score,
    flags,
    uniqueCharacters: characters.size,
    uniqueLocations: locations.size,
    uniqueCameras: cameras.size,
  };
}

export function suggestAlternatives(
  target: AssetMetadata,
  store: MetadataStore,
  excluded: Set<string>,
): AssetMetadata[] {
  const candidates: Array<{ meta: AssetMetadata; score: number }> = [];
  for (const meta of Object.values(store)) {
    if (meta.url === target.url) continue;
    if (excluded.has(meta.url)) continue;

    let score = 0;
    if (target.scene && meta.scene === target.scene) score += 5;
    if (target.beat && meta.beat === target.beat) score += 4;
    if (target.episode && meta.episode === target.episode) score += 3;
    const sharedChars = target.character.filter((c) =>
      meta.character.includes(c),
    ).length;
    score += sharedChars * 2;

    if (target.camera && meta.camera && meta.camera !== target.camera) score += 3;
    if (target.location && meta.location !== target.location) score += 1;

    score -= meta.usageCount;

    if (score > 0) candidates.push({ meta, score });
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates.slice(0, 5).map((c) => c.meta);
}
