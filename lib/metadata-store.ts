import { promises as fs } from "fs";
import path from "path";
import {
  AssetMetadata,
  MetadataStore,
  emptyMetadata,
  findSimilar,
} from "./metadata";

const DATA_FILE = path.resolve(process.cwd(), "data", "asset-metadata.json");

let cache: MetadataStore | null = null;

export async function readStore(): Promise<MetadataStore> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    cache = JSON.parse(raw) as MetadataStore;
    return cache;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      cache = {};
      return cache;
    }
    throw err;
  }
}

async function writeStore(store: MetadataStore): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  cache = store;
}

export function clearCache() {
  cache = null;
}

export async function upsertMetadata(
  partial: Partial<AssetMetadata> & { url: string; filename?: string },
): Promise<AssetMetadata> {
  const store = await readStore();
  const existing = store[partial.url];
  const base = existing ?? emptyMetadata(partial.url, partial.filename ?? "");
  const merged: AssetMetadata = {
    ...base,
    ...partial,
    url: partial.url,
    filename: partial.filename ?? base.filename,
    character: partial.character ?? base.character,
    action: partial.action ?? base.action,
    mood: partial.mood ?? base.mood,
    similarTo: partial.similarTo ?? base.similarTo,
    updatedAt: new Date().toISOString(),
  };
  store[partial.url] = merged;
  await writeStore(store);
  return merged;
}

export async function upsertMany(
  entries: Array<Partial<AssetMetadata> & { url: string; filename?: string }>,
): Promise<AssetMetadata[]> {
  const store = await readStore();
  const out: AssetMetadata[] = [];
  for (const partial of entries) {
    const existing = store[partial.url];
    const base = existing ?? emptyMetadata(partial.url, partial.filename ?? "");
    const merged: AssetMetadata = {
      ...base,
      ...partial,
      url: partial.url,
      filename: partial.filename ?? base.filename,
      character: partial.character ?? base.character,
      action: partial.action ?? base.action,
      mood: partial.mood ?? base.mood,
      similarTo: partial.similarTo ?? base.similarTo,
      updatedAt: new Date().toISOString(),
    };
    store[partial.url] = merged;
    out.push(merged);
  }
  await writeStore(store);
  return out;
}

export async function deleteMetadata(url: string): Promise<boolean> {
  const store = await readStore();
  if (!(url in store)) return false;
  delete store[url];
  for (const meta of Object.values(store)) {
    meta.similarTo = meta.similarTo.filter((u) => u !== url);
  }
  await writeStore(store);
  return true;
}

export async function bumpUsage(urls: string[]): Promise<void> {
  if (urls.length === 0) return;
  const store = await readStore();
  for (const url of urls) {
    if (store[url]) {
      store[url].usageCount += 1;
      store[url].updatedAt = new Date().toISOString();
    }
  }
  await writeStore(store);
}

export async function linkSimilar(
  target: { url: string; filename: string },
): Promise<string[]> {
  const store = await readStore();
  const similar = findSimilar(target, store);
  if (similar.length === 0) return [];

  const existing = store[target.url] ?? emptyMetadata(target.url, target.filename);
  const merged = Array.from(new Set([...existing.similarTo, ...similar]));
  existing.similarTo = merged;
  existing.filename = target.filename;
  existing.updatedAt = new Date().toISOString();
  store[target.url] = existing;

  for (const url of similar) {
    if (!store[url]) continue;
    if (!store[url].similarTo.includes(target.url)) {
      store[url].similarTo = [...store[url].similarTo, target.url];
      store[url].updatedAt = new Date().toISOString();
    }
  }

  await writeStore(store);
  return similar;
}
