"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { RAILWAY_BASE } from "@/lib/config";
import { formatSize, getAssetType } from "@/lib/format";
import {
  AssetMetadata,
  emptyMetadata,
  suggestFromFilename,
} from "@/lib/metadata";

type Status = "pending" | "uploading" | "done" | "error";

type Item = {
  id: string;
  file: File;
  status: Status;
  progress: number;
  error?: string;
  url?: string;
  uploadedFilename?: string;
  similarCount?: number;
  suggested?: AssetMetadata;
};

const ACCEPT = ".mp4,.mov,.webm,.mp3,.wav,.m4a,.flac,audio/*,video/*";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function UploadView({ onUploaded }: { onUploaded?: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [autoTag, setAutoTag] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  const stats = useMemo(() => {
    const total = items.length;
    const uploaded = items.filter((i) => i.status === "done").length;
    const failed = items.filter((i) => i.status === "error").length;
    const bytes = items.reduce((s, i) => s + i.file.size, 0);
    const pending = items.filter((i) => i.status === "pending").length;
    const tagged = items.filter((i) => i.status === "done" && i.suggested).length;
    return { total, uploaded, failed, bytes, pending, tagged };
  }, [items]);

  const addFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files);
    setItems((prev) => [
      ...prev,
      ...arr.map((file) => ({
        id: crypto.randomUUID(),
        file,
        status: "pending" as Status,
        progress: 0,
      })),
    ]);
  }, []);

  async function uploadOne(id: string, withTagging: boolean) {
    let target: Item | undefined;
    setItems((prev) => {
      target = prev.find((i) => i.id === id);
      return prev.map((i) => (i.id === id ? { ...i, status: "uploading", progress: 5 } : i));
    });
    if (!target) return;

    try {
      const base64 = await fileToBase64(target.file);
      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, progress: 35 } : i)));

      const type = getAssetType(target.file.name);
      const res = await fetch(`${RAILWAY_BASE}/assets/upload`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          filename: target.file.name,
          data: base64,
          contentType: target.file.type || undefined,
          category: type === "audio" ? "music" : "video",
        }),
      });

      setItems((prev) => prev.map((i) => (i.id === id ? { ...i, progress: 65 } : i)));

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 140)}` : ""}`);
      }

      let result: { url?: string; path?: string; filename?: string } = {};
      try {
        result = await res.json();
      } catch {}

      const url = result.url || result.path || result.filename;
      const uploadedFilename = result.filename || target.file.name;

      let similarCount: number | undefined;
      let suggested: AssetMetadata | undefined;

      if (url && withTagging) {
        try {
          const similarRes = await fetch("/api/metadata/similar", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ url, filename: uploadedFilename }),
          });
          if (similarRes.ok) {
            const sim = (await similarRes.json()) as { ok: boolean; similar?: string[] };
            similarCount = sim.similar?.length ?? 0;
          }
        } catch {}

        suggested = suggestFromFilename(
          uploadedFilename,
          emptyMetadata(url, uploadedFilename),
        );
        const hasAnyTag =
          suggested.character.length > 0 ||
          suggested.action.length > 0 ||
          suggested.mood.length > 0 ||
          suggested.location ||
          suggested.camera ||
          suggested.timeOfDay ||
          suggested.narrativeRole ||
          suggested.episode ||
          suggested.scene ||
          suggested.beat;
        if (hasAnyTag) {
          try {
            await fetch("/api/metadata", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify(suggested),
            });
          } catch {}
        } else {
          suggested = undefined;
        }
      }

      setItems((prev) =>
        prev.map((i) =>
          i.id === id
            ? {
                ...i,
                status: "done",
                progress: 100,
                url,
                uploadedFilename,
                similarCount,
                suggested,
              }
            : i,
        ),
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setItems((prev) =>
        prev.map((i) =>
          i.id === id ? { ...i, status: "error", progress: 100, error: message } : i,
        ),
      );
    }
  }

  async function uploadAll() {
    setBusy(true);
    const pending = items.filter((i) => i.status === "pending").map((i) => i.id);
    for (const id of pending) {
      await uploadOne(id, autoTag);
    }
    setBusy(false);
    onUploaded?.();
  }

  function clearDone() {
    setItems((prev) => prev.filter((i) => i.status !== "done"));
  }

  function clearAll() {
    setItems([]);
  }

  function copyUrls() {
    const lines = items
      .filter((i) => i.status === "done" && i.url)
      .map((i) => `${i.file.name} -> ${RAILWAY_BASE}${i.url}`);
    if (lines.length === 0) return;
    navigator.clipboard.writeText(lines.join("\n"));
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Queued" value={stats.total} />
        <Stat label="Uploaded" value={stats.uploaded} accent="emerald" />
        <Stat label="Auto-tagged" value={stats.tagged} accent="cyan" />
        <Stat label="Failed" value={stats.failed} accent="rose" />
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`group relative cursor-pointer rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
          dragOver
            ? "border-[#00d4ff] bg-[#00d4ff]/5"
            : "border-zinc-800 hover:border-zinc-700"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="text-base font-medium text-zinc-200">
          Drop files here or tap to browse
        </div>
        <div className="mt-1 text-xs text-zinc-500">
          MP4, MOV, MP3, WAV, M4A — multiple files OK
        </div>
        <div className="mt-3 text-[10px] uppercase tracking-widest text-zinc-600">
          Railway accepts base64 JSON · keep large files under ~8 MB each
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={uploadAll}
          disabled={busy || stats.pending === 0}
          className="rounded-lg bg-[#00d4ff] px-4 py-2 text-sm font-semibold text-black transition hover:bg-[#33dfff] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Uploading…" : `Upload All (${stats.pending})`}
        </button>
        <label className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 text-xs text-zinc-300">
          <input
            type="checkbox"
            checked={autoTag}
            onChange={(e) => setAutoTag(e.target.checked)}
            className="accent-[#00d4ff]"
          />
          Auto-tag from filename + detect similar
        </label>
        <button
          onClick={clearDone}
          disabled={stats.uploaded === 0}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
        >
          Clear Completed
        </button>
        <button
          onClick={copyUrls}
          disabled={stats.uploaded === 0}
          className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm text-zinc-300 hover:border-zinc-700 disabled:opacity-40"
        >
          Copy URLs
        </button>
        <button
          onClick={clearAll}
          disabled={items.length === 0}
          className="ml-auto rounded-lg border border-rose-900/50 bg-transparent px-4 py-2 text-sm text-rose-400 hover:bg-rose-950/40 disabled:opacity-40"
        >
          Clear All
        </button>
      </div>

      {items.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-zinc-900">
          {items.map((item, idx) => (
            <Row key={item.id} item={item} index={idx} />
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
  accent?: "emerald" | "rose" | "cyan";
}) {
  const color =
    accent === "emerald"
      ? "text-emerald-400"
      : accent === "rose"
      ? "text-rose-400"
      : accent === "cyan"
      ? "text-[#00d4ff]"
      : "text-[#00d4ff]";
  return (
    <div className="rounded-xl border border-zinc-900 bg-zinc-950/60 p-3">
      <div className={`text-xl font-bold tabular-nums ${color}`}>{value}</div>
      <div className="mt-0.5 text-[10px] uppercase tracking-widest text-zinc-500">
        {label}
      </div>
    </div>
  );
}

function Row({ item, index }: { item: Item; index: number }) {
  const statusColor: Record<Status, string> = {
    pending: "text-zinc-500",
    uploading: "text-[#00d4ff]",
    done: "text-emerald-400",
    error: "text-rose-400",
  };
  const borderColor: Record<Status, string> = {
    pending: "",
    uploading: "border-l-2 border-[#00d4ff]",
    done: "border-l-2 border-emerald-500/60",
    error: "border-l-2 border-rose-500/60",
  };
  const statusLabel: Record<Status, string> = {
    pending: "Pending",
    uploading: "Uploading",
    done: "Done",
    error: "Failed",
  };

  const tagPreview = item.suggested
    ? [
        ...item.suggested.character,
        item.suggested.location,
        item.suggested.camera,
        item.suggested.timeOfDay,
      ].filter(Boolean)
    : [];

  return (
    <div
      className={`grid grid-cols-[2rem_1fr_auto_5rem] items-center gap-3 px-3 py-2 text-xs ${
        index > 0 ? "border-t border-zinc-900" : ""
      } ${borderColor[item.status]}`}
    >
      <span className="text-right text-zinc-600 tabular-nums">{index + 1}</span>
      <div className="min-w-0">
        <div className="truncate text-zinc-200" title={item.file.name}>
          {item.file.name}
        </div>
        {item.status === "error" && item.error && (
          <div className="mt-0.5 truncate text-[10px] text-rose-400/80" title={item.error}>
            {item.error}
          </div>
        )}
        {item.status === "uploading" && (
          <div className="mt-1 h-0.5 w-full overflow-hidden rounded bg-zinc-900">
            <div
              className="h-full bg-[#00d4ff] transition-all"
              style={{ width: `${item.progress}%` }}
            />
          </div>
        )}
        {item.status === "done" && (tagPreview.length > 0 || item.similarCount) && (
          <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px]">
            {tagPreview.slice(0, 4).map((t) => (
              <span
                key={t}
                className="rounded-full border border-[#00d4ff]/30 bg-[#00d4ff]/10 px-1.5 py-0.5 text-[#00d4ff]"
              >
                {t}
              </span>
            ))}
            {item.similarCount && item.similarCount > 0 ? (
              <span className="rounded-full bg-purple-950/60 px-1.5 py-0.5 text-[#c084fc]">
                {item.similarCount} similar found
              </span>
            ) : null}
          </div>
        )}
      </div>
      <span className="tabular-nums text-zinc-500">{formatSize(item.file.size)}</span>
      <span className={`text-right text-[10px] uppercase tracking-wider ${statusColor[item.status]}`}>
        {statusLabel[item.status]}
      </span>
    </div>
  );
}
