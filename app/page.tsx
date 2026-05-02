"use client";

import Link from "next/link";
import { useState } from "react";
import UploadView from "@/components/upload-view";
import VaultView from "@/components/vault-view";
import ComposerView from "@/components/composer-view";
import Header from "@/components/header";

type Tab = "upload" | "vault" | "composer";

export default function Home() {
  const [tab, setTab] = useState<Tab>("upload");
  const [vaultRefreshKey, setVaultRefreshKey] = useState(0);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-4 sm:px-6">
        <div className="mb-5 flex gap-1 rounded-xl border border-zinc-900 bg-zinc-950/60 p-1">
          <TabButton active={tab === "upload"} onClick={() => setTab("upload")}>
            Deposit
          </TabButton>
          <TabButton
            active={tab === "vault"}
            onClick={() => {
              setTab("vault");
              setVaultRefreshKey((k) => k + 1);
            }}
          >
            Vault
          </TabButton>
          <TabButton
            active={tab === "composer"}
            onClick={() => {
              setTab("composer");
              setVaultRefreshKey((k) => k + 1);
            }}
          >
            Composer
          </TabButton>
          <Link
            href="/tracker"
            className="flex-1 rounded-lg px-4 py-2 text-center text-sm font-medium text-zinc-400 transition hover:text-zinc-200"
          >
            Tracker
          </Link>
          <Link
            href="/dashboard"
            className="flex-1 rounded-lg px-4 py-2 text-center text-sm font-medium text-zinc-400 transition hover:text-[#F5A623]"
          >
            Dashboard
          </Link>
        </div>

        {tab === "upload" && (
          <UploadView onUploaded={() => setVaultRefreshKey((k) => k + 1)} />
        )}
        {tab === "vault" && <VaultView refreshKey={vaultRefreshKey} />}
        {tab === "composer" && <ComposerView refreshKey={vaultRefreshKey} />}
      </main>
    </>
  );
}

function TabButton({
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
      className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition ${
        active
          ? "bg-gradient-to-r from-[#00d4ff] to-[#7b2faf] text-black shadow-[0_0_24px_rgba(0,212,255,0.2)]"
          : "text-zinc-400 hover:text-zinc-200"
      }`}
    >
      {children}
    </button>
  );
}
