"use client";

import { useCallback, useEffect, useState } from "react";
import type { AssetMetadata, MetadataStore } from "./metadata";

export function useMetadataStore(refreshKey?: number) {
  const [store, setStore] = useState<MetadataStore>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/metadata", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { ok: boolean; store: MetadataStore };
      setStore(data.store ?? {});
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload, refreshKey]);

  const save = useCallback(
    async (entry: Partial<AssetMetadata> & { url: string }) => {
      const res = await fetch("/api/metadata", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(entry),
      });
      if (!res.ok) throw new Error(`Save failed: ${res.status}`);
      const data = (await res.json()) as { ok: boolean; saved: AssetMetadata };
      setStore((prev) => ({ ...prev, [data.saved.url]: data.saved }));
      return data.saved;
    },
    [],
  );

  const saveMany = useCallback(
    async (entries: Array<Partial<AssetMetadata> & { url: string }>) => {
      const res = await fetch("/api/metadata", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entries }),
      });
      if (!res.ok) throw new Error(`Bulk save failed: ${res.status}`);
      const data = (await res.json()) as {
        ok: boolean;
        saved: AssetMetadata[];
      };
      setStore((prev) => {
        const next = { ...prev };
        for (const m of data.saved) next[m.url] = m;
        return next;
      });
      return data.saved;
    },
    [],
  );

  const linkSimilar = useCallback(
    async (url: string, filename: string) => {
      const res = await fetch("/api/metadata/similar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url, filename }),
      });
      if (!res.ok) return [];
      const data = (await res.json()) as { ok: boolean; similar: string[] };
      await reload();
      return data.similar ?? [];
    },
    [reload],
  );

  const bumpUsage = useCallback(
    async (urls: string[]) => {
      if (urls.length === 0) return;
      await fetch("/api/metadata/usage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      await reload();
    },
    [reload],
  );

  return { store, loading, error, reload, save, saveMany, linkSimilar, bumpUsage };
}
