"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ACTION_SUGGESTIONS,
  AssetMetadata,
  CAMERA_OPTIONS,
  CHARACTER_SUGGESTIONS,
  LOCATION_SUGGESTIONS,
  MOOD_SUGGESTIONS,
  NARRATIVE_ROLE_OPTIONS,
  TIME_OF_DAY_OPTIONS,
  emptyMetadata,
  suggestFromFilename,
} from "@/lib/metadata";

export type TagTarget = {
  url: string;
  filename: string;
  fullUrl: string;
  type: "video" | "audio" | "other";
};

type Props = {
  targets: TagTarget[];
  initialMetadata: Record<string, AssetMetadata | undefined>;
  onClose: () => void;
  onSave: (entries: Array<Partial<AssetMetadata> & { url: string }>) => Promise<void>;
};

type Form = {
  character: string[];
  location: string;
  action: string[];
  mood: string[];
  camera: string;
  timeOfDay: string;
  narrativeRole: string;
  episode: string;
  scene: string;
  beat: string;
  notes: string;
};

const EMPTY_FORM: Form = {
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
  notes: "",
};

export default function TagEditor({
  targets,
  initialMetadata,
  onClose,
  onSave,
}: Props) {
  const isBulk = targets.length > 1;
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (targets.length === 0) return;
    if (isBulk) {
      setForm(EMPTY_FORM);
      return;
    }
    const t = targets[0];
    const existing = initialMetadata[t.url];
    const seed = existing ?? suggestFromFilename(t.filename, emptyMetadata(t.url, t.filename));
    setForm({
      character: seed.character,
      location: seed.location,
      action: seed.action,
      mood: seed.mood,
      camera: seed.camera,
      timeOfDay: seed.timeOfDay,
      narrativeRole: seed.narrativeRole,
      episode: seed.episode,
      scene: seed.scene,
      beat: seed.beat,
      notes: seed.notes,
    });
  }, [targets, initialMetadata, isBulk]);

  const single = !isBulk ? targets[0] : null;
  const singleMeta = single ? initialMetadata[single.url] : undefined;

  async function handleSave() {
    setBusy(true);
    setError(null);
    try {
      const entries = targets.map((t) => {
        const existing = initialMetadata[t.url];
        const partial: Partial<AssetMetadata> & { url: string } = {
          url: t.url,
          filename: t.filename,
        };
        if (isBulk) {
          if (form.character.length > 0) partial.character = form.character;
          if (form.action.length > 0) partial.action = form.action;
          if (form.mood.length > 0) partial.mood = form.mood;
          if (form.location) partial.location = form.location;
          if (form.camera) partial.camera = form.camera as AssetMetadata["camera"];
          if (form.timeOfDay) partial.timeOfDay = form.timeOfDay as AssetMetadata["timeOfDay"];
          if (form.narrativeRole) partial.narrativeRole = form.narrativeRole as AssetMetadata["narrativeRole"];
          if (form.episode) partial.episode = form.episode;
          if (form.scene) partial.scene = form.scene;
          if (form.beat) partial.beat = form.beat;
          if (form.notes) partial.notes = form.notes;
          return partial;
        }
        return {
          ...partial,
          character: form.character,
          location: form.location,
          action: form.action,
          mood: form.mood,
          camera: form.camera as AssetMetadata["camera"],
          timeOfDay: form.timeOfDay as AssetMetadata["timeOfDay"],
          narrativeRole: form.narrativeRole as AssetMetadata["narrativeRole"],
          episode: form.episode,
          scene: form.scene,
          beat: form.beat,
          notes: form.notes,
          usageCount: existing?.usageCount ?? 0,
          similarTo: existing?.similarTo ?? [],
        };
      });
      await onSave(entries);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function applySuggestions() {
    if (!single) return;
    const seed = suggestFromFilename(single.filename, emptyMetadata(single.url, single.filename));
    setForm({
      character: merge(form.character, seed.character),
      location: form.location || seed.location,
      action: merge(form.action, seed.action),
      mood: merge(form.mood, seed.mood),
      camera: form.camera || seed.camera,
      timeOfDay: form.timeOfDay || seed.timeOfDay,
      narrativeRole: form.narrativeRole || seed.narrativeRole,
      episode: form.episode || seed.episode,
      scene: form.scene || seed.scene,
      beat: form.beat || seed.beat,
      notes: form.notes,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 py-8"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-[0_0_60px_rgba(0,212,255,0.08)]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-zinc-900 px-5 py-3">
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-widest text-zinc-500">
              {isBulk ? `Bulk tag · ${targets.length} clips` : "Tag clip"}
            </div>
            <div className="truncate text-sm text-zinc-200">
              {isBulk
                ? `${targets[0]?.filename}${targets.length > 1 ? ` + ${targets.length - 1} more` : ""}`
                : targets[0]?.filename}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md border border-zinc-800 px-3 py-1 text-xs text-zinc-400 hover:border-zinc-700"
          >
            Close
          </button>
        </header>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-[16rem_1fr]">
          {single && (
            <div className="space-y-3">
              <div className="aspect-video overflow-hidden rounded-lg border border-zinc-900 bg-black">
                {single.type === "video" ? (
                  <video
                    src={single.fullUrl}
                    muted
                    playsInline
                    autoPlay
                    loop
                    className="h-full w-full object-cover"
                  />
                ) : single.type === "audio" ? (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#1a0a2e] via-[#0d1117] to-[#0a1628]">
                    <div className="text-3xl text-[#ff0080]">♪</div>
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-700">?</div>
                )}
              </div>
              <button
                onClick={applySuggestions}
                className="w-full rounded-md border border-[#00d4ff]/40 bg-[#00d4ff]/5 px-3 py-1.5 text-xs text-[#00d4ff] hover:bg-[#00d4ff]/10"
              >
                Auto-suggest from filename
              </button>
              {singleMeta && (
                <div className="rounded-md border border-zinc-900 bg-black/40 p-2 text-[10px] text-zinc-500">
                  Used {singleMeta.usageCount}× · Last edited {new Date(singleMeta.updatedAt).toLocaleDateString()}
                  {singleMeta.similarTo.length > 0 && (
                    <div className="mt-1 text-amber-400/80">
                      {singleMeta.similarTo.length} similar clip{singleMeta.similarTo.length === 1 ? "" : "s"} on file
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {isBulk && (
            <div className="rounded-lg border border-zinc-900 bg-black/40 p-4 text-xs text-zinc-400">
              <div className="mb-2 text-[10px] uppercase tracking-widest text-zinc-500">
                Bulk mode
              </div>
              Only fields you fill in will be applied. Empty fields are left untouched on each clip.
            </div>
          )}

          <div className="space-y-4">
            <ChipField
              label="Character"
              values={form.character}
              suggestions={CHARACTER_SUGGESTIONS}
              onChange={(v) => setForm({ ...form, character: v })}
            />
            <SelectField
              label="Location"
              value={form.location}
              options={LOCATION_SUGGESTIONS}
              onChange={(v) => setForm({ ...form, location: v })}
              freeText
            />
            <ChipField
              label="Action"
              values={form.action}
              suggestions={ACTION_SUGGESTIONS}
              onChange={(v) => setForm({ ...form, action: v })}
            />
            <ChipField
              label="Mood"
              values={form.mood}
              suggestions={MOOD_SUGGESTIONS}
              onChange={(v) => setForm({ ...form, mood: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <SelectField
                label="Camera"
                value={form.camera}
                options={[...CAMERA_OPTIONS]}
                onChange={(v) => setForm({ ...form, camera: v })}
              />
              <SelectField
                label="Time of day"
                value={form.timeOfDay}
                options={[...TIME_OF_DAY_OPTIONS]}
                onChange={(v) => setForm({ ...form, timeOfDay: v })}
              />
            </div>
            <SelectField
              label="Narrative role"
              value={form.narrativeRole}
              options={[...NARRATIVE_ROLE_OPTIONS]}
              onChange={(v) => setForm({ ...form, narrativeRole: v })}
            />
            <div className="grid grid-cols-3 gap-3">
              <TextField
                label="Episode"
                value={form.episode}
                onChange={(v) => setForm({ ...form, episode: v })}
              />
              <TextField
                label="Scene"
                value={form.scene}
                onChange={(v) => setForm({ ...form, scene: v })}
              />
              <TextField
                label="Beat"
                value={form.beat}
                onChange={(v) => setForm({ ...form, beat: v })}
              />
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
                className="w-full rounded-lg border border-zinc-800 bg-black/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00d4ff]"
              />
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-zinc-900 px-5 py-3">
          {error ? (
            <div className="text-xs text-rose-400">{error}</div>
          ) : (
            <div className="text-[10px] uppercase tracking-widest text-zinc-600">
              Saves to data/asset-metadata.json
            </div>
          )}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-300 hover:border-zinc-700"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={busy}
              className="rounded-lg bg-[#00d4ff] px-4 py-2 text-sm font-semibold text-black transition hover:bg-[#33dfff] disabled:opacity-40"
            >
              {busy ? "Saving…" : isBulk ? `Apply to ${targets.length}` : "Save"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function merge(a: string[], b: string[]) {
  const out = [...a];
  for (const v of b) if (!out.includes(v)) out.push(v);
  return out;
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-1 text-[10px] uppercase tracking-widest text-zinc-500">
      {children}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-zinc-800 bg-black/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00d4ff]"
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
  freeText,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  freeText?: boolean;
}) {
  const [custom, setCustom] = useState(value && !options.includes(value) ? true : false);
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      {custom ? (
        <div className="flex gap-1">
          <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="custom value"
            className="flex-1 rounded-lg border border-zinc-800 bg-black/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00d4ff]"
          />
          <button
            type="button"
            onClick={() => {
              setCustom(false);
              onChange("");
            }}
            className="rounded-lg border border-zinc-800 bg-black/40 px-3 text-xs text-zinc-400 hover:border-zinc-700"
          >
            ×
          </button>
        </div>
      ) : (
        <select
          value={value}
          onChange={(e) => {
            if (e.target.value === "__custom__") {
              setCustom(true);
              onChange("");
            } else {
              onChange(e.target.value);
            }
          }}
          className="w-full rounded-lg border border-zinc-800 bg-black/60 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-[#00d4ff]"
        >
          <option value="">—</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
          {freeText && <option value="__custom__">+ custom…</option>}
        </select>
      )}
    </div>
  );
}

function ChipField({
  label,
  values,
  suggestions,
  onChange,
}: {
  label: string;
  values: string[];
  suggestions: string[];
  onChange: (v: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const remaining = useMemo(
    () => suggestions.filter((s) => !values.includes(s)),
    [suggestions, values],
  );

  function add(v: string) {
    const trimmed = v.trim();
    if (!trimmed) return;
    if (values.includes(trimmed)) return;
    onChange([...values, trimmed]);
    setDraft("");
  }

  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-zinc-800 bg-black/60 p-2">
        {values.map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange(values.filter((x) => x !== v))}
            className="group flex items-center gap-1 rounded-full border border-[#00d4ff]/40 bg-[#00d4ff]/10 px-2 py-0.5 text-xs text-[#00d4ff]"
          >
            {v}
            <span className="text-zinc-500 group-hover:text-rose-400">×</span>
          </button>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            }
          }}
          placeholder={values.length === 0 ? "Type to add…" : ""}
          className="min-w-[6rem] flex-1 bg-transparent text-sm text-zinc-100 outline-none"
        />
      </div>
      {remaining.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {remaining.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="rounded-full border border-zinc-800 bg-zinc-950 px-2 py-0.5 text-[10px] text-zinc-500 hover:border-zinc-700 hover:text-zinc-300"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
