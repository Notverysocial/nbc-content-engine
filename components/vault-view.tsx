"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RAILWAY_BASE } from "@/lib/config";
import {
  formatDate,
  formatSize,
  getAssetType,
  parseSizeString,
} from "@/lib/format";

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

export type VaultViewHandle = { refresh: () => void };

export default function VaultView({
  refreshKey,
}: {
  refreshKey?: number;
}) {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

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
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (filter !== "all" && a.type !== filter) return false;
      if (q && !a.filename.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assets, filter, query]);

  const stats = useMemo(() => {
    const videos = assets.filter((a) => a.type === "video").length;
    const audio = assets.filter((a) => a.type === "audio").length;
    const total = assets.length;
    const bytes = assets.reduce((s, a) => s + a.sizeBytes, 0);
    return { videos, audio, total, bytes };
  }, [assets]);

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

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total" value={stats.total} />
        <Stat label="Video" value={stats.videos} accent="cyan" />
        <Stat label="Audio" value={stats.audio} accent="magenta" />
        <Stat label="Storage" value={formatSize(stats.bytes)} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <FilterBtn active={filter === "all"} onClick={() => setFilter("all")}>
          All
        </FilterBtn>
        <FilterBtn active={filter === "video"} onClick={() => setFilter("video")}>
          Video
        </FilterBtn>
        <FilterBtn active={filter === "audio"} onClick={() => setFilter("audio")}>
          Audio
        </FilterBtn>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search filenames…"
          className="ml-1 min-w-0 flex-1 rounded-full border border-zinc-800 bg-zinc-950 px-4 py-1.5 text-sm text-zinc-200 outline-none focus:border-[#00d4ff]"
        />
        <button
          onClick={load}
          className="rounded-full border border-zinc-800 bg-zinc-950 px-4 py-1.5 text-sm text-zinc-300 hover:border-zinc-700"
        >
          Refresh
        </button>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#00d4ff]/30 bg-[#00d4ff]/5 px-3 py-2 text-sm text-[#00d4ff]">
          <span>{selected.size} selected</span>
          <button
            onClick={downloadSelected}
            className="ml-auto rounded-md bg-[#00d4ff] px-3 py-1 text-xs font-semibold text-black hover:bg-[#33dfff]"
          >
            Download
          </button>
          <button
            onClick={selectAllFiltered}
            className="rounded-md border border-zinc-800 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-700"
          >
            Select All
          </button>
          <button
            onClick={clearSelection}
            className="rounded-md border border-zinc-800 px-3 py-1 text-xs text-zinc-300 hover:border-zinc-700"
          >
            Clear
          </button>
        </div>
      )}

      {loading && <div className="py-12 text-center text-sm text-zinc-500">Loading…</div>}
      {error && (
        <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 p-4 text-sm text-rose-300">
          Failed to load assets: {error}
          <div className="mt-1 text-xs text-rose-400/70">
            Check that Railway is running.
          </div>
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
              selected={selected.has(a.id)}
              onToggle={() => toggle(a.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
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

function AssetCard({
  asset,
  selected,
  onToggle,
}: {
  asset: Asset;
  selected: boolean;
  onToggle: () => void;
}) {
  const [hover, setHover] = useState(false);
  const display = asset.filename.replace(/_[a-f0-9]{8}(\.[a-z0-9]+)$/i, "$1");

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
          <div className="flex h-full w-full items-center justify-center text-zinc-700">
            ?
          </div>
        )}
      </div>

      <div className="space-y-1 p-3">
        <div className="truncate text-xs text-zinc-200" title={asset.filename}>
          {display}
        </div>
        <div className="flex items-center justify-between text-[10px] text-zinc-500">
          <span className="uppercase tracking-wider">
            {asset.type} · {asset.sizeStr || formatSize(asset.sizeBytes)}
          </span>
          <span>{formatDate(asset.uploadedAt)}</span>
        </div>
        <a
          href={asset.fullUrl}
          download={asset.filename}
          rel="noopener"
          className="mt-2 inline-flex w-full items-center justify-center rounded-md border border-zinc-800 bg-black/40 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-[#00d4ff] hover:text-[#00d4ff]"
        >
          Download
        </a>
      </div>
    </div>
  );
}
