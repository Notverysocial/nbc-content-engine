import Link from "next/link";
import Header from "@/components/header";

type ProductionStatus = "shipped" | "in-production" | "needs-renders" | "not-started";

type Production = {
  id: string;
  title: string;
  song: string;
  unitLabel: string;
  total: number;
  rendered: number;
  hearted: number;
  submitted: number;
  remaining: number;
  status: ProductionStatus;
  note?: string;
};

const PRODUCTIONS: Production[] = [
  {
    id: "inheritance-pt2",
    title: "The Inheritance — Part II",
    song: "Climax",
    unitLabel: "beats",
    total: 22,
    rendered: 22,
    hearted: 22,
    submitted: 22,
    remaining: 0,
    status: "shipped",
    note: "Locked, animated, composed, posted.",
  },
  {
    id: "jade-pilot",
    title: "Jade Pilot — The Yield",
    song: "Chrome Doctrine",
    unitLabel: "scenes",
    total: 17,
    rendered: 17,
    hearted: 13,
    submitted: 17,
    remaining: 4,
    status: "in-production",
    note: "13 of 17 hearted. 4 awaiting heart decision.",
  },
  {
    id: "pizza-boy-plot-twist",
    title: "Pizza Boy — Plot Twist",
    song: "Plot Twist",
    unitLabel: "scenes",
    total: 20,
    rendered: 12,
    hearted: 0,
    submitted: 12,
    remaining: 8,
    status: "in-production",
    note: "12 of 20 submitted to Seedance. 8 still to send.",
  },
  {
    id: "convenience-store",
    title: "Convenience Store",
    song: "TBD",
    unitLabel: "acts",
    total: 6,
    rendered: 0,
    hearted: 0,
    submitted: 0,
    remaining: 6,
    status: "needs-renders",
    note: "Story locked. No renders submitted yet.",
  },
];

const STATUS_META: Record<
  ProductionStatus,
  { label: string; ring: string; text: string; bg: string }
> = {
  shipped: {
    label: "Shipped",
    ring: "border-[#F5A623]/50",
    text: "text-[#F5A623]",
    bg: "bg-[#F5A623]/10",
  },
  "in-production": {
    label: "In Production",
    ring: "border-[#00d4ff]/40",
    text: "text-[#00d4ff]",
    bg: "bg-[#00d4ff]/10",
  },
  "needs-renders": {
    label: "Needs Renders",
    ring: "border-amber-600/40",
    text: "text-amber-400",
    bg: "bg-amber-600/10",
  },
  "not-started": {
    label: "Not Started",
    ring: "border-zinc-800",
    text: "text-zinc-500",
    bg: "bg-zinc-900/40",
  },
};

export const dynamic = "force-static";

export default function DashboardPage() {
  const totalEpisodes = PRODUCTIONS.length;
  const totalScenes = PRODUCTIONS.reduce((sum, p) => sum + p.total, 0);
  const totalRendered = PRODUCTIONS.reduce((sum, p) => sum + p.rendered, 0);
  const totalRemaining = PRODUCTIONS.reduce((sum, p) => sum + p.remaining, 0);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-4 sm:px-6 [font-family:var(--font-display),system-ui,sans-serif]">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-100">
              <span className="text-[#F5A623]">Production</span> Dashboard
            </h2>
            <p className="mt-0.5 text-[10px] uppercase tracking-[0.25em] text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
              Episodes · Singles · Pipeline
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/tracker"
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:border-[#F5A623]/50 hover:text-[#F5A623]"
            >
              Tracker →
            </Link>
            <Link
              href="/"
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 hover:border-zinc-700"
            >
              ← Engine
            </Link>
          </div>
        </div>

        <section className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Episodes" value={totalEpisodes} />
          <Stat label="Total Scenes" value={totalScenes} />
          <Stat label="Rendered" value={totalRendered} accent="gold" />
          <Stat label="Remaining" value={totalRemaining} accent="amber" />
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PRODUCTIONS.map((p) => (
            <ProductionCard key={p.id} production={p} />
          ))}
        </section>
      </main>
    </>
  );
}

function ProductionCard({ production: p }: { production: Production }) {
  const meta = STATUS_META[p.status];
  const completion = p.total === 0 ? 0 : Math.round((p.rendered / p.total) * 100);

  return (
    <article
      className={`group rounded-xl border bg-zinc-950/60 p-5 transition hover:border-[#F5A623]/40 ${meta.ring}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-zinc-100">{p.title}</h3>
          <p className="mt-0.5 truncate text-xs text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
            ♪ {p.song}
          </p>
        </div>
        <span
          className={`shrink-0 rounded-md border px-2 py-1 text-[10px] uppercase tracking-wider [font-family:var(--font-jetbrains),monospace] ${meta.ring} ${meta.bg} ${meta.text}`}
        >
          {meta.label}
        </span>
      </header>

      <div className="mt-4 grid grid-cols-4 gap-2 text-center">
        <Pill label="Total" value={p.total} unit={p.unitLabel} />
        <Pill label="Rendered" value={p.rendered} accent="gold" />
        <Pill label="Hearted" value={p.hearted} accent="cyan" />
        <Pill label="Remaining" value={p.remaining} accent="amber" />
      </div>

      <div className="mt-4 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
          <span>Progress</span>
          <span className="tabular-nums text-zinc-300">{completion}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full border border-zinc-900 bg-zinc-950">
          <div
            className="h-full bg-gradient-to-r from-[#F5A623] to-[#ffce5e] transition-all"
            style={{ width: `${completion}%` }}
          />
        </div>
      </div>

      {p.note && (
        <p className="mt-3 text-xs leading-relaxed text-zinc-400">{p.note}</p>
      )}
    </article>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number | string;
  accent?: "gold" | "cyan" | "amber";
}) {
  const color =
    accent === "gold"
      ? "text-[#F5A623]"
      : accent === "cyan"
      ? "text-[#00d4ff]"
      : accent === "amber"
      ? "text-amber-400"
      : "text-zinc-100";
  return (
    <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-4">
      <div className={`text-3xl font-bold tabular-nums ${color}`}>{value}</div>
      <div className="mt-1 text-[10px] uppercase tracking-widest text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
        {label}
      </div>
    </div>
  );
}

function Pill({
  label,
  value,
  unit,
  accent,
}: {
  label: string;
  value: number;
  unit?: string;
  accent?: "gold" | "cyan" | "amber";
}) {
  const color =
    accent === "gold"
      ? "text-[#F5A623]"
      : accent === "cyan"
      ? "text-[#00d4ff]"
      : accent === "amber"
      ? "text-amber-400"
      : "text-zinc-100";
  return (
    <div className="rounded-lg border border-zinc-900 bg-black/30 px-2 py-2">
      <div className={`text-lg font-bold tabular-nums ${color}`}>{value}</div>
      <div className="mt-0.5 text-[9px] uppercase tracking-wider text-zinc-500 [font-family:var(--font-jetbrains),monospace]">
        {unit ? `${label} ${unit}` : label}
      </div>
    </div>
  );
}
