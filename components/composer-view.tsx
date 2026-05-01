"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RAILWAY_BASE } from "@/lib/config";
import { getAssetType, parseSizeString } from "@/lib/format";
import { useMetadataStore } from "@/lib/metadata-client";
import {
  AssetMetadata,
  emptyMetadata,
  scoreDiversity,
  suggestAlternatives,
} from "@/lib/metadata";

type RawAsset = {
  filename: string;
  url: string;
  size: string;
  uploaded: string;
};

type Asset = {
  id: string;
  filename: string;
  url: string;
  fullUrl: string;
  type: "video" | "audio" | "other";
  sizeBytes: number;
};

export default function ComposerView({ refreshKey }: { refreshKey?: number }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sequence, setSequence] = useState<string[]>([]);
  const [browse, setBrowse] = useState("");
  const [showAlternativesFor, setShowAlternativesFor] = useState<number | null>(null);

  const meta = useMetadataStore(refreshKey);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${RAILWAY_BASE}/assets/list`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { success?: boolean; assets?: RawAsset[]; error?: string };
      if (!data.success || !Array.isArray(data.assets)) {
        throw new Error(data.error || "Unexpected response shape");
      }
      const mapped = data.assets
        .map<Asset>((a) => ({
          id: a.url,
          filename: a.filename,
          url: a.url,
          fullUrl: `${RAILWAY_BASE}${a.url}`,
          type: getAssetType(a.filename),
          sizeBytes: parseSizeString(a.size),
        }))
        .filter((a) => a.type === "video");
      setAssets(mapped);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const assetByUrl = useMemo(() => {
    const map = new Map<string, Asset>();
    for (const a of assets) map.set(a.url, a);
    return map;
  }, [assets]);

  const sequenceMeta = useMemo<AssetMetadata[]>(() => {
    return sequence.map((url) => {
      const asset = assetByUrl.get(url);
      const m = meta.store[url];
      if (m) return m;
      return emptyMetadata(url, asset?.filename ?? url);
    });
  }, [sequence, assetByUrl, meta.store]);

  const report = useMemo(() => scoreDiversity(sequenceMeta), [sequenceMeta]);

  const inSequence = useMemo(() => new Set(sequence), [sequence]);

  const browseFiltered = useMemo(() => {
    const q = browse.trim().toLowerCase();
    return assets.filter((a) => {
      if (inSequence.has(a.url)) return false;
      if (!q) return true;
      const m = meta.store[a.url];
      const haystack =
        a.filename.toLowerCase() +
        " " +
        (m
          ? [
              m.location,
              m.episode && `ep${m.episode}`,
              ...m.character,
              ...m.action,
              m.camera,
              m.timeOfDay,
              m.narrativeRole,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase()
          : "");
      return haystack.includes(q);
    });
  }, [assets, browse, inSequence, meta.store]);

  const alternativesByIndex = useMemo(() => {
    if (showAlternativesFor === null) return null;
    const target = sequenceMeta[showAlternativesFor];
    if (!target) return null;
    return suggestAlternatives(target, meta.store, inSequence);
  }, [showAlternativesFor, sequenceMeta, meta.store, inSequence]);

  function add(url: string) {
    if (sequence.includes(url)) return;
    setSequence([...sequence, url]);
  }

  function remove(idx: number) {
    setSequence(sequence.filter((_, i) => i !== idx));
    if (showAlternativesFor === idx) setShowAlternativesFor(null);
  }

  function move(idx: number, delta: number) {
    const next = [...sequence];
    const newIdx = idx + delta;
    if (newIdx < 0 || newIdx >= next.length) return;
    [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
    setSequence(next);
  }

  function replace(idx: number, url: string) {
    setSequence(sequence.map((u, i) => (i === idx ? url : u)));
    setShowAlternativesFor(null);
  }

  async function commitUsage() {
    if (sequence.length === 0) return;
    await meta.bumpUsage(sequence);
  }

  const flagsByIndex = useMemo(() => {
    const map = new Map<number, typeof report.flags>();
    for (const f of report.flags) {
      const arr = map.get(f.index) ?? [];
      arr.push(f);
      map.set(f.index, arr);
    }
    return map;
  }, [report.flags]);

  const scoreColor =
    report.score >= 70 ? "text-emerald-400" : report.score >= 40 ? "text-amber-400" : "text-rose-400";

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <div className={`text-3xl font-bold tabular-nums ${scoreColor}`}>
              {sequence.length === 0 ? "—" : report.score}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">
              Diversity score
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <Stat label="Clips" value={sequence.length} />
            <Stat label="Characters" value={report.uniqueCharacters} />
            <Stat label="Locations" value={report.uniqueLocations} />
          </div>
          <div className="ml-auto flex gap-2">
            <button
              onClick={() => setSequence([])}
              disabled={sequence.length === 0}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
            >
              Clear
            </button>
            <button
              onClick={commitUsage}
              disabled={sequence.length === 0}
              className="rounded-lg bg-[#00d4ff] px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-[#33dfff] disabled:opacity-40"
            >
              Commit usage ({sequence.length})
            </button>
          </div>
        </div>
        {report.flags.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-1 text-[11px] text-zinc-400 sm:grid-cols-2">
            {report.flags.slice(0, 6).map((f, i) => (
              <div
                key={i}
                className={`rounded-md px-2 py-1 ${
                  f.kind === "overused"
                    ? "bg-amber-950/40 text-amber-300"
                    : "bg-rose-950/30 text-rose-300"
                }`}
              >
                #{f.index + 1}: {f.message}
              </div>
            ))}
            {report.flags.length > 6 && (
              <div className="px-2 py-1 text-zinc-500">
                +{report.flags.length - 6} more flag{report.flags.length - 6 === 1 ? "" : "s"}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="text-[10px] uppercase tracking-widest text-zinc-500">
          Sequence
        </div>
        {sequence.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/30 p-8 text-center text-sm text-zinc-500">
            Pick clips below to build a sequence. Diversity flags appear as you add.
          </div>
        ) : (
          <ol className="space-y-2">
            {sequence.map((url, idx) => {
              const asset = assetByUrl.get(url);
              const m = sequenceMeta[idx];
              const flags = flagsByIndex.get(idx) ?? [];
              const isOpen = showAlternativesFor === idx;
              return (
                <li
                  key={`${url}-${idx}`}
                  className={`rounded-xl border bg-zinc-950/60 ${
                    flags.length > 0 ? "border-amber-900/60" : "border-zinc-900"
                  }`}
                >
                  <div className="flex items-center gap-3 p-3">
                    <span className="w-6 text-right font-mono text-xs text-zinc-500">
                      {idx + 1}
                    </span>
                    <div className="aspect-video w-32 shrink-0 overflow-hidden rounded-md border border-zinc-900 bg-black">
                      {asset ? (
                        <video
                          src={asset.fullUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-700">?</div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs text-zinc-200">
                        {asset?.filename ?? url}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1 text-[10px]">
                        {m.character.slice(0, 3).map((c) => (
                          <span key={c} className="rounded-full border border-[#00d4ff]/40 bg-[#00d4ff]/10 px-1.5 py-0.5 text-[#00d4ff]">
                            {c}
                          </span>
                        ))}
                        {m.location && (
                          <span className="rounded-full border border-emerald-700/40 bg-emerald-950/40 px-1.5 py-0.5 text-emerald-300">
                            {m.location}
                          </span>
                        )}
                        {m.camera && (
                          <span className="rounded-full border border-zinc-700 bg-zinc-900 px-1.5 py-0.5 text-zinc-300">
                            {m.camera}
                          </span>
                        )}
                        {m.timeOfDay && (
                          <span className="rounded-full border border-amber-700/40 bg-amber-950/40 px-1.5 py-0.5 text-amber-300">
                            {m.timeOfDay}
                          </span>
                        )}
                        {m.usageCount > 2 && (
                          <span className="rounded-full bg-amber-950/60 px-1.5 py-0.5 text-amber-400">
                            used {m.usageCount}×
                          </span>
                        )}
                      </div>
                      {flags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-rose-300">
                          {flags.map((f, fi) => (
                            <span key={fi} className="rounded-md bg-rose-950/40 px-1.5 py-0.5">
                              {f.message}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => move(idx, -1)}
                        disabled={idx === 0}
                        className="rounded-md border border-zinc-800 px-2 py-1 text-[10px] text-zinc-400 hover:border-zinc-700 disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => move(idx, 1)}
                        disabled={idx === sequence.length - 1}
                        className="rounded-md border border-zinc-800 px-2 py-1 text-[10px] text-zinc-400 hover:border-zinc-700 disabled:opacity-30"
                      >
                        ↓
                      </button>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => setShowAlternativesFor(isOpen ? null : idx)}
                        className={`rounded-md px-2 py-1 text-[10px] ${
                          isOpen
                            ? "bg-[#00d4ff] text-black"
                            : "border border-zinc-800 text-zinc-300 hover:border-zinc-700"
                        }`}
                      >
                        Swap
                      </button>
                      <button
                        onClick={() => remove(idx)}
                        className="rounded-md border border-rose-900/50 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-950/40"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="border-t border-zinc-900 bg-black/30 p-3">
                      <div className="mb-2 text-[10px] uppercase tracking-widest text-zinc-500">
                        Suggested alternatives (same scene, different angle)
                      </div>
                      {alternativesByIndex && alternativesByIndex.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {alternativesByIndex.map((alt) => {
                            const altAsset = assetByUrl.get(alt.url);
                            return (
                              <button
                                key={alt.url}
                                onClick={() => replace(idx, alt.url)}
                                className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-2 text-left text-xs text-zinc-300 hover:border-[#00d4ff]"
                              >
                                <div className="aspect-video w-16 shrink-0 overflow-hidden rounded bg-black">
                                  {altAsset && (
                                    <video
                                      src={altAsset.fullUrl}
                                      muted
                                      playsInline
                                      preload="metadata"
                                      className="h-full w-full object-cover"
                                    />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="truncate">{alt.filename}</div>
                                  <div className="truncate text-[10px] text-zinc-500">
                                    {[alt.camera, alt.location].filter(Boolean).join(" · ")}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-500">
                          No tagged alternatives. Tag more clips with the same scene/beat to get
                          suggestions.
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-widest text-zinc-500">
            Add clips
          </span>
          <input
            value={browse}
            onChange={(e) => setBrowse(e.target.value)}
            placeholder="Search by filename, character, location…"
            className="ml-auto min-w-0 flex-1 rounded-full border border-zinc-800 bg-zinc-950 px-4 py-1.5 text-sm text-zinc-200 outline-none focus:border-[#00d4ff]"
          />
          <button
            onClick={load}
            className="rounded-full border border-zinc-800 bg-zinc-950 px-4 py-1.5 text-sm text-zinc-300 hover:border-zinc-700"
          >
            Refresh
          </button>
        </div>
        {loading && <div className="py-8 text-center text-sm text-zinc-500">Loading…</div>}
        {error && (
          <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}
        {!loading && (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {browseFiltered.slice(0, 24).map((a) => {
              const m = meta.store[a.url];
              return (
                <button
                  key={a.id}
                  onClick={() => add(a.url)}
                  className="overflow-hidden rounded-lg border border-zinc-900 bg-zinc-950/60 text-left transition hover:border-[#00d4ff]"
                >
                  <div className="aspect-video w-full bg-black">
                    <video
                      src={a.fullUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="space-y-1 p-2">
                    <div className="truncate text-[11px] text-zinc-200">{a.filename}</div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span>{m ? `Used ${m.usageCount}×` : "untagged"}</span>
                      {m?.usageCount && m.usageCount > 2 ? (
                        <span className="text-amber-400">overused</span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
            {browseFiltered.length > 24 && (
              <div className="col-span-full text-center text-[10px] text-zinc-500">
                Showing first 24 of {browseFiltered.length} matches — narrow your search.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg border border-zinc-900 bg-black/40 px-3 py-2">
      <div className="text-base font-bold tabular-nums text-zinc-100">{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-zinc-500">{label}</div>
    </div>
  );
}
