"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

export default function Header() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function logout() {
    await fetch("/api/login", { method: "DELETE" });
    startTransition(() => {
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <header className="border-b border-zinc-900 bg-gradient-to-r from-[#1a0a2e] via-[#0d1117] to-[#0a1628]">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-[#00d4ff] via-[#7b2faf] to-[#ff0080] bg-clip-text text-transparent sm:text-xl">
            NBC CONTENT ENGINE
          </h1>
          <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-zinc-500">
            Deposit · Vault · Composer
          </p>
        </div>
        <button
          onClick={logout}
          disabled={pending}
          className="rounded-md border border-zinc-800 bg-black/40 px-3 py-1.5 text-xs text-zinc-400 hover:border-zinc-700 hover:text-zinc-200 disabled:opacity-40"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}
