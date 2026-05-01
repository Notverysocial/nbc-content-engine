"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { EpisodeReport, SceneRow, SceneStatus } from "@/lib/tracker";

type EpisodeRef = { id: string; name: string };

const STATUS_META: Record<
  SceneStatus,
  { label: string; icon: string; dot: string; ring: string; text: string }
> = {
  "not-started": {
    label: "Not Started",
    icon: "⬜",
    dot: "bg-zinc-700",
    ring: "border-zinc-800",
    text: "text-zinc-500",
  },
  "in-runway": {
    label: "In Runway",
    icon: "🔄",
    dot: "bg-[#00d4ff]",
    ring: "border-[#00d4ff]/40",
    text: "text-[#00d4ff]",
  },
  hearted: {
    label: "Hearted",
    icon: "💜",
    dot: "bg-[#f59e0b]",
    ring: "border-[#f59e0b]/50",
    text: "text-[#f59e0b]",
  },
  "in-engine": {
    label: "In Engine",
    icon: "✅",
    dot: "bg-emerald-500",
    ring: "border-emerald-500/40",
    text: "text-emerald-400",
  },
};

export default function TrackerView({
  episodes,
  initialEpisodeId,
  initialReport,
}: {
  episodes: EpisodeRef[];
  initialEpisodeId: string;
  initialReport: EpisodeReport | null;
}) {
  const [episodeId, setEpisodeId] = useState(initialEpisodeId);
  const [report, setReport] = useState<EpisodeReport | null>(initialReport);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tracker/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReport(data.report as EpisodeReport);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (episodeId !== initialEpisodeId) {
      load(episodeId);
    }
  }, [episodeId, initialEpisodeId, load]);

  return (
    <div className="space-y-6 [font-family:var(--font-display),system-ui,sans-serif]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-[#00d4ff] via-[#7b2faf] to-[#ff0080] bg-clip-text text-transparent">
            Production Tracker
          </h2>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.25em] text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
            Scene · Runway · Engine
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
            Episode
          </label>
          <select
            value={episodeId}
            onChange={(e) => setEpisodeId(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-950/80 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-[#00d4ff] [font-family:var(--font-jetbrains),monospace]"
          >
            {episodes.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => load(episodeId)}
            disabled={loading}
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <Link
            href="/"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:border-zinc-700"
          >
            ← Engine
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-900/50 bg-rose-950/30 p-4 text-sm text-rose-300">
          {error}
        </div>
      )}

      {!report && !error && (
        <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-12 text-center text-sm text-zinc-500">
          {loading ? "Loading…" : "No report"}
        </div>
      )}

      {report && (
        <>
          <SummaryRow report={report} />
          <ProgressBar value={report.summary.completion} />
          {report.needsAttention.length > 0 && (
            <NeedsAttention rows={report.needsAttention} />
          )}
          {report.scenes.length === 0 ? (
            <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-12 text-center text-sm text-zinc-500">
              No scenes defined for this episode yet.
            </div>
          ) : (
            <SceneSection title="Scenes" rows={report.scenes} />
          )}
          {report.buffer.length > 0 && (
            <SceneSection title="Buffer (20% rule)" rows={report.buffer} dim />
          )}
        </>
      )}
    </div>
  );
}

function SummaryRow({ report }: { report: EpisodeReport }) {
  const { summary } = report;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      <Stat label={`${summary.inEngine}/${summary.total} engine`} value={summary.inEngine} accent="emerald" />
      <Stat label="In Runway" value={summary.inRunway} accent="cyan" />
      <Stat label="Hearted" value={summary.hearted} accent="amber" />
      <Stat label="Not Started" value={summary.notStarted} />
      <Stat label="Complete" value={`${summary.completion}%`} accent="cyan" />
    </div>
  );
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
        <span>Completion</span>
        <span className="tabular-nums">{value}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full border border-zinc-900 bg-zinc-950">
        <div
          className="h-full bg-gradient-to-r from-[#00d4ff] via-[#7b2faf] to-[#ff0080] transition-all"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function NeedsAttention({ rows }: { rows: SceneRow[] }) {
  return (
    <div className="rounded-xl border border-[#f59e0b]/40 bg-[#f59e0b]/5 p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#f59e0b] [font-family:var(--font-jetbrains),monospace]">
        <span>💜</span>
        <span>Needs Attention — Hearted, awaiting Engine upload</span>
        <span className="ml-auto rounded-full bg-[#f59e0b]/20 px-2 py-0.5 text-[10px] text-[#f59e0b]">
          {rows.length}
        </span>
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
        {rows.map((r) => (
          <li
            key={r.key}
            className="flex items-center gap-2 rounded-md border border-zinc-900 bg-zinc-950/60 px-2 py-1.5 text-zinc-300"
          >
            <span className="rounded border border-[#f59e0b]/40 bg-black/40 px-1.5 py-0.5 text-[10px] text-[#f59e0b] tabular-nums [font-family:var(--font-jetbrains),monospace]">
              {r.number}
            </span>
            <span className="truncate">{r.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SceneSection({
  title,
  rows,
  dim,
}: {
  title: string;
  rows: SceneRow[];
  dim?: boolean;
}) {
  return (
    <section className="space-y-3">
      <h3
        className={`text-xs uppercase tracking-[0.25em] [font-family:var(--font-jetbrains),monospace] ${
          dim ? "text-zinc-600" : "text-zinc-400"
        }`}
      >
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {rows.map((r) => (
          <SceneCard key={r.key} row={r} dim={dim} />
        ))}
      </div>
    </section>
  );
}

function SceneCard({ row, dim }: { row: SceneRow; dim?: boolean }) {
  const meta = STATUS_META[row.status];
  return (
    <div
      className={`group relative overflow-hidden rounded-xl border bg-zinc-950/60 transition hover:border-zinc-700 ${meta.ring} ${dim ? "opacity-80" : ""}`}
    >
      <div className="aspect-video w-full bg-black">
        {row.railwayUrl ? (
          <video
            src={row.railwayUrl}
            muted
            playsInline
            preload="metadata"
            loop
            className="h-full w-full object-cover"
            onMouseEnter={(e) => (e.currentTarget as HTMLVideoElement).play().catch(() => {})}
            onMouseLeave={(e) => (e.currentTarget as HTMLVideoElement).pause()}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl opacity-70">
            {meta.icon}
          </div>
        )}
        <div className="absolute left-2 top-2 flex items-center gap-1.5 rounded-md border border-zinc-800 bg-black/70 px-2 py-1 text-[10px] tabular-nums [font-family:var(--font-jetbrains),monospace]">
          <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
          <span className="text-zinc-300">{row.number}</span>
        </div>
        <div className={`absolute right-2 top-2 rounded-md border bg-black/70 px-2 py-1 text-[10px] uppercase tracking-wider [font-family:var(--font-jetbrains),monospace] ${meta.ring} ${meta.text}`}>
          {meta.label}
        </div>
      </div>
      <div className="space-y-1 p-3">
        <div className="truncate text-sm text-zinc-100" title={row.name}>
          {row.name}
        </div>
        <div className="line-clamp-2 text-[11px] text-zinc-500" title={row.prompt}>
          {row.prompt || "—"}
        </div>
        {(row.submittedAt || row.railwayFilename) && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
            {row.submittedAt && <span>Sent {row.submittedAt}</span>}
            {row.railwayFilename && (
              <span className="truncate text-emerald-400/80" title={row.railwayFilename}>
                {row.railwayFilename}
              </span>
            )}
          </div>
        )}
      </div>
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
  accent?: "cyan" | "magenta" | "amber" | "emerald";
}) {
  const color =
    accent === "amber"
      ? "text-[#f59e0b]"
      : accent === "emerald"
      ? "text-emerald-400"
      : accent === "magenta"
      ? "text-[#ff0080]"
      : accent === "cyan"
      ? "text-[#00d4ff]"
      : "text-zinc-100";
  return (
    <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-3">
      <div className={`text-2xl font-bold tabular-nums ${color}`}>{value}</div>
      <div className="mt-0.5 text-[10px] uppercase tracking-widest text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
        {label}
      </div>
    </div>
  );
}
