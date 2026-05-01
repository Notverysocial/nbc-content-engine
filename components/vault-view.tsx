"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RAILWAY_BASE } from "@/lib/config";
import {
  formatDate,
  formatSize,
  getAssetType,
  parseSizeString,
} from "@/lib/format";
import { useMetadataStore } from "@/lib/metadata-client";
import {
  AssetMetadata,
  CAMERA_OPTIONS,
  CHARACTER_SUGGESTIONS,
  LOCATION_SUGGESTIONS,
  NARRATIVE_ROLE_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  emptyMetadata,
} from "@/lib/metadata";
import TagEditor, { TagTarget } from "./tag-editor";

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
  sizeStr: string;
  sizeBytes: number;
  uploadedAt: Date;
  type: "video" | "audio" | "other";
  fullUrl: string;
};

type Filter = "all" | "video" | "audio";

type Filters = {
  type: Filter;
  query: string;
  character: string;
  location: string;
  camera: string;
  timeOfDay: string;
  narrativeRole: string;
  episode: string;
  unusedOnly: boolean;
  taggedOnly: boolean;
};

const EMPTY_FILTERS: Filters = {
  type: "all",
  query: "",
  character: "",
  location: "",
  camera: "",
  timeOfDay: "",
  narrativeRole: "",
  episode: "",
  unusedOnly: false,
  taggedOnly: false,
};

export default function VaultView({ refreshKey }: { refreshKey?: number }) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<TagTarget[] | null>(null);
  const [advanced, setAdvanced] = useState(false);

  const meta = useMetadataStore(refreshKey);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${RAILWAY_BASE}/assets/list`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        success?: boolean;
        assets?: RawAsset[];
        error?: string;
      };
      if (!data.success || !Array.isArray(data.assets)) {
        throw new Error(data.error || "Unexpected response shape");
      }
      const mapped = data.assets.map<Asset>((a) => ({
        id: a.url,
        filename: a.filename,
        url: a.url,
        sizeStr: a.size,
        sizeBytes: parseSizeString(a.size),
        uploadedAt: new Date(a.uploaded),
        type: getAssetType(a.filename),
        fullUrl: `${RAILWAY_BASE}${a.url}`,
      }));
      mapped.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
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

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    return assets.filter((a) => {
      if (filters.type !== "all" && a.type !== filters.type) return false;
      const m = meta.store[a.url];
      if (filters.taggedOnly && !m) return false;
      if (filters.unusedOnly && (m?.usageCount ?? 0) > 0) return false;
      if (filters.character && !m?.character.includes(filters.character)) return false;
      if (filters.location && m?.location !== filters.location) return false;
      if (filters.camera && m?.camera !== filters.camera) return false;
      if (filters.timeOfDay && m?.timeOfDay !== filters.timeOfDay) return false;
      if (filters.narrativeRole && m?.narrativeRole !== filters.narrativeRole) return false;
      if (filters.episode && m?.episode !== filters.episode) return false;
      if (q) {
        const haystack =
          a.filename.toLowerCase() +
          " " +
          (m
            ? [
                m.location,
                m.episode && `ep${m.episode}`,
                m.scene && `s${m.scene}`,
                m.beat && `beat${m.beat}`,
                ...m.character,
                ...m.action,
                ...m.mood,
                m.camera,
                m.timeOfDay,
                m.narrativeRole,
                m.notes,
              ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
            : "");
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [assets, filters, meta.store]);

  const stats = useMemo(() => {
    const videos = assets.filter((a) => a.type === "video").length;
    const audio = assets.filter((a) => a.type === "audio").length;
    const total = assets.length;
    const tagged = assets.filter((a) => meta.store[a.url]).length;
    return { videos, audio, total, tagged };
  }, [assets, meta.store]);

  const characterValues = useMemo(
    () => collectFieldValues(meta.store, (m) => m.character, CHARACTER_SUGGESTIONS),
    [meta.store],
  );
  const locationValues = useMemo(
    () =>
      collectFieldValues(
        meta.store,
        (m) => (m.location ? [m.location] : []),
        LOCATION_SUGGESTIONS,
      ),
    [meta.store],
  );
  const episodeValues = useMemo(
    () =>
      Array.from(
        new Set(
          Object.values(meta.store)
            .map((m) => m.episode)
            .filter(Boolean),
        ),
      ).sort(),
    [meta.store],
  );

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllFiltered() {
    setSelected(new Set(filtered.map((a) => a.id)));
  }

  function clearSelection() {
    setSelected(new Set());
  }

  async function downloadSelected() {
    const targets = filtered.filter((a) => selected.has(a.id));
    for (const a of targets) {
      const link = document.createElement("a");
      link.href = a.fullUrl;
      link.download = a.filename;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      await new Promise((r) => setTimeout(r, 200));
    }
  }

  function startEditOne(a: Asset) {
    setEditing([
      { url: a.url, filename: a.filename, fullUrl: a.fullUrl, type: a.type },
    ]);
  }

  function startBulkEdit() {
    const targets = filtered
      .filter((a) => selected.has(a.id))
      .map<TagTarget>((a) => ({
        url: a.url,
        filename: a.filename,
        fullUrl: a.fullUrl,
        type: a.type,
      }));
    if (targets.length === 0) return;
    setEditing(targets);
  }

  const editingInitial = useMemo(() => {
    if (!editing) return {} as Record<string, AssetMetadata | undefined>;
    const out: Record<string, AssetMetadata | undefined> = {};
    for (const t of editing) out[t.url] = meta.store[t.url];
    return out;
  }, [editing, meta.store]);

  const activeFilterCount =
    (filters.character ? 1 : 0) +
    (filters.location ? 1 : 0) +
    (filters.camera ? 1 : 0) +
    (filters.timeOfDay ? 1 : 0) +
    (filters.narrativeRole ? 1 : 0) +
    (filters.episode ? 1 : 0) +
    (filters.unusedOnly ? 1 : 0) +
    (filters.taggedOnly ? 1 : 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total" value={stats.total} />
        <Stat label="Tagged" value={`${stats.tagged}/${stats.total}`} accent="cyan" />
        <Stat label="Video" value={stats.videos} accent="cyan" />
        <Stat label="Audio" value={stats.audio} accent="magenta" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterBtn active={filters.type === "all"} onClick={() => setFilters({ ...filters, type: "all" })}>
          All
        </FilterBtn>
        <FilterBtn active={filters.type === "video"} onClick={() => setFilters({ ...filters, type: "video" })}>
          Video
        </FilterBtn>
        <FilterBtn active={filters.type === "audio"} onClick={() => setFilters({ ...filters, type: "audio" })}>
          Audio
        </FilterBtn>
        <input
          value={filters.query}
          onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          placeholder="Search filename, character, location, beat…"
          className="ml-1 min-w-0 flex-1 rounded-full border border-zinc-800 bg-zinc-950 px-4 py-1.5 text-sm text-zinc-200 outline-none focus:border-[#00d4ff]"
        />
        <button
          onClick={() => setAdvanced((v) => !v)}
          className={`rounded-full border px-4 py-1.5 text-sm transition ${
            advanced || activeFilterCount > 0
              ? "border-[#00d4ff] text-[#00d4ff]"
              : "border-zinc-800 text-zinc-300 hover:border-zinc-700"
          }`}
        >
          Filters{activeFilterCount > 0 && ` · ${activeFilterCount}`}
        </button>
        <button
          onClick={() => {
            load();
            meta.reload();
          }}
          className="rounded-full border border-zinc-800 bg-zinc-950 px-4 py-1.5 text-sm text-zinc-300 hover:border-zinc-700"
        >
          Refresh
        </button>
      </div>

      {advanced && (
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-900 bg-zinc-950/60 p-4 sm:grid-cols-2 md:grid-cols-3">
          <FilterSelect
            label="Character"
            value={filters.character}
            options={characterValues}
            onChange={(v) => setFilters({ ...filters, character: v })}
          />
          <FilterSelect
            label="Location"
            value={filters.location}
            options={locationValues}
            onChange={(v) => setFilters({ ...filters, location: v })}
          />
          <FilterSelect
            label="Camera"
            value={filters.camera}
            options={[...CAMERA_OPTIONS]}
            onChange={(v) => setFilters({ ...filters, camera: v })}
          />
          <FilterSelect
            label="Time of day"
            value={filters.timeOfDay}
            options={[...TIME_OF_DAY_OPTIONS]}
            onChange={(v) => setFilters({ ...filters, timeOfDay: v })}
          />
          <FilterSelect
            label="Narrative role"
            value={filters.narrativeRole}
            options={[...NARRATIVE_ROLE_OPTIONS]}
            onChange={(v) => setFilters({ ...filters, narrativeRole: v })}
          />
          <FilterSelect
            label="Episode"
            value={filters.episode}
            options={episodeValues}
            onChange={(v) => setFilters({ ...filters, episode: v })}
          />
          <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={filters.unusedOnly}
              onChange={(e) => setFilters({ ...filters, unusedOnly: e.target.checked })}
              className="accent-[#00d4ff]"
            />
            Only never-used clips
          </label>
          <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={filters.taggedOnly}
              onChange={(e) => setFilters({ ...filters, taggedOnly: e.target.checked })}
              className="accent-[#00d4ff]"
            />
            Only tagged clips
          </label>
          <button
            onClick={() => setFilters({ ...EMPTY_FILTERS, type: filters.type, query: filters.query })}
            className="rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 text-xs text-zinc-400 hover:border-zinc-700"
          >
            Reset filters
          </button>
        </div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#00d4ff]/30 bg-[#00d4ff]/5 px-3 py-2 text-sm text-[#00d4ff]">
          <span>{selected.size} selected</span>
          <button
            onClick={startBulkEdit}
            className="rounded-md bg-[#00d4ff] px-3 py-1 text-xs font-semibold text-black hover:bg-[#33dfff]"
          >
            Bulk tag
          </button>
          <button
            onClick={downloadSelected}
            className="rounded-md border border-zinc-800 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-700"
          >
            Download
          </button>
          <button
            onClick={selectAllFiltered}
            className="rounded-md border border-zinc-800 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-700"
          >
            Select all filtered
          </button>
          <button
            onClick={clearSelection}
            className="ml-auto rounded-md border border-zinc-800 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-700"
          >
            Clear
          </button>
        </div>
      )}

      {loading && <div className="py-12 text-center text-sm text-zinc-500">Loading…</div>}
      {error && (
        <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 p-4 text-sm text-rose-300">
          Failed to load assets: {error}
          <div className="mt-1 text-xs text-rose-400/70">Check that Railway is running.</div>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-12 text-center text-sm text-zinc-500">
          No assets match.
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((a) => (
            <AssetCard
              key={a.id}
              asset={a}
              metadata={meta.store[a.url]}
              similarLookup={(url) => meta.store[url]}
              selected={selected.has(a.id)}
              onToggle={() => toggle(a.id)}
              onTag={() => startEditOne(a)}
            />
          ))}
        </div>
      )}

      {editing && (
        <TagEditor
          targets={editing}
          initialMetadata={editingInitial}
          onClose={() => setEditing(null)}
          onSave={async (entries) => {
            await meta.saveMany(entries);
          }}
        />
      )}
    </div>
  );
}

function collectFieldValues(
  store: Record<string, AssetMetadata>,
  pick: (m: AssetMetadata) => string[],
  fallback: string[],
): string[] {
  const seen = new Set<string>();
  for (const m of Object.values(store)) {
    for (const v of pick(m)) if (v) seen.add(v);
  }
  for (const v of fallback) seen.add(v);
  return Array.from(seen).sort();
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: "cyan" | "magenta";
}) {
  const color =
    accent === "magenta"
      ? "text-[#ff0080]"
      : accent === "cyan"
      ? "text-[#00d4ff]"
      : "text-zinc-100";
  return (
    <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-3">
      <div className={`text-xl font-bold tabular-nums ${color}`}>{value}</div>
      <div className="mt-0.5 text-[10px] uppercase tracking-widest text-zinc-500">
        {label}
      </div>
    </div>
  );
}

function FilterBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-sm transition ${
        active
          ? "border-[#00d4ff] bg-[#00d4ff] text-black"
          : "border-zinc-800 bg-transparent text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-widest text-zinc-500">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-zinc-800 bg-black/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00d4ff]"
      >
        <option value="">Any</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

function AssetCard({
  asset,
  metadata,
  similarLookup,
  selected,
  onToggle,
  onTag,
}: {
  asset: Asset;
  metadata?: AssetMetadata;
  similarLookup: (url: string) => AssetMetadata | undefined;
  selected: boolean;
  onToggle: () => void;
  onTag: () => void;
}) {
  const [hover, setHover] = useState(false);
  const display = asset.filename.replace(/_[a-f0-9]{8}(\.[a-z0-9]+)$/i, "$1");

  const m = metadata ?? emptyMetadata(asset.url, asset.filename);
  const tags = [
    ...m.character.map((c) => ({ label: c, kind: "char" as const })),
    m.location && { label: m.location, kind: "loc" as const },
    m.camera && { label: m.camera, kind: "cam" as const },
    m.timeOfDay && { label: m.timeOfDay, kind: "tod" as const },
    m.narrativeRole && { label: m.narrativeRole, kind: "role" as const },
  ].filter(Boolean) as Array<{ label: string; kind: "char" | "loc" | "cam" | "tod" | "role" }>;

  const beatLabel =
    [m.episode && `EP${m.episode}`, m.scene && `S${m.scene}`, m.beat && `B${m.beat}`]
      .filter(Boolean)
      .join("·") || null;

  const overused = m.usageCount > 2;

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={`group relative overflow-hidden rounded-xl border bg-zinc-950/60 transition ${
        selected
          ? "border-[#00d4ff] shadow-[0_0_24px_rgba(0,212,255,0.15)]"
          : "border-zinc-900 hover:border-zinc-700"
      }`}
    >
      <button
        onClick={onToggle}
        aria-label={selected ? "Deselect" : "Select"}
        className={`absolute left-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-md border text-xs ${
          selected
            ? "border-[#00d4ff] bg-[#00d4ff] text-black"
            : "border-zinc-700 bg-black/60 text-transparent hover:text-zinc-400"
        }`}
      >
        ✓
      </button>

      {beatLabel && (
        <div className="absolute right-2 top-2 z-10 rounded-md border border-[#7b2faf]/50 bg-black/70 px-2 py-0.5 text-[10px] font-mono text-[#c084fc]">
          {beatLabel}
        </div>
      )}

      <div className="aspect-video w-full bg-black">
        {asset.type === "video" ? (
          <video
            src={hover ? asset.fullUrl : undefined}
            poster=""
            muted
            playsInline
            preload="none"
            autoPlay={hover}
            loop
            className="h-full w-full object-cover"
          />
        ) : asset.type === "audio" ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1a0a2e] via-[#0d1117] to-[#0a1628]">
            <div className="text-3xl text-[#ff0080]">♪</div>
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-700">?</div>
        )}
      </div>

      <div className="space-y-2 p-3">
        <div className="truncate text-xs text-zinc-200" title={asset.filename}>
          {display}
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tags.slice(0, 6).map((t, i) => (
              <span
                key={i}
                className={`rounded-full px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${tagColor(t.kind)}`}
              >
                {t.label}
              </span>
            ))}
            {tags.length > 6 && (
              <span className="text-[9px] text-zinc-600">+{tags.length - 6}</span>
            )}
          </div>
        )}
        <div className="flex items-center justify-between text-[10px] text-zinc-500">
          <span className="uppercase tracking-wider">
            {asset.type} · {asset.sizeStr || formatSize(asset.sizeBytes)}
          </span>
          <span>{formatDate(asset.uploadedAt)}</span>
        </div>
        <div className="flex items-center gap-1.5 text-[10px]">
          <span className={overused ? "text-amber-400" : "text-zinc-500"}>
            {m.usageCount > 0 ? `Used ${m.usageCount}×` : "Unused"}
          </span>
          {overused && (
            <span className="rounded-full bg-amber-950/60 px-1.5 py-0.5 text-amber-400">
              overused
            </span>
          )}
          {m.similarTo.length > 0 && (
            <span className="rounded-full bg-purple-950/60 px-1.5 py-0.5 text-[#c084fc]">
              {m.similarTo.length} similar
            </span>
          )}
        </div>
        {m.similarTo.length > 0 && (
          <details className="text-[10px] text-zinc-500">
            <summary className="cursor-pointer hover:text-zinc-300">Similar clips</summary>
            <ul className="mt-1 space-y-0.5 pl-2">
              {m.similarTo.slice(0, 4).map((u) => {
                const s = similarLookup(u);
                return (
                  <li key={u} className="truncate text-zinc-400" title={s?.filename ?? u}>
                    · {s?.filename ?? u.split("/").pop()}
                  </li>
                );
              })}
            </ul>
          </details>
        )}
        <div className="flex gap-1.5 pt-1">
          <button
            onClick={onTag}
            className="flex-1 rounded-md border border-[#00d4ff]/40 bg-[#00d4ff]/5 px-3 py-1.5 text-xs text-[#00d4ff] transition hover:bg-[#00d4ff]/10"
          >
            {metadata ? "Edit tags" : "Tag"}
          </button>
          <a
            href={asset.fullUrl}
            download={asset.filename}
            rel="noopener"
            className="rounded-md border border-zinc-800 bg-black/40 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700"
          >
            ↓
          </a>
        </div>
      </div>
    </div>
  );
}

function tagColor(kind: "char" | "loc" | "cam" | "tod" | "role") {
  switch (kind) {
    case "char":
      return "border border-[#00d4ff]/40 bg-[#00d4ff]/10 text-[#00d4ff]";
    case "loc":
      return "border border-emerald-700/40 bg-emerald-950/40 text-emerald-300";
    case "cam":
      return "border border-zinc-700 bg-zinc-900 text-zinc-300";
    case "tod":
      return "border border-amber-700/40 bg-amber-950/40 text-amber-300";
    case "role":
      return "border border-[#ff0080]/40 bg-[#ff0080]/10 text-[#ff0080]";
  }
}
