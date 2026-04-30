"use client";

import { Suspense, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginShell />}>
      <LoginForm />
    </Suspense>
  );
}

function LoginShell({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex-1 flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-[#00d4ff] via-[#7b2faf] to-[#ff0080] bg-clip-text text-transparent">
            NBC CONTENT ENGINE
          </h1>
          <p className="mt-2 text-xs text-zinc-500 uppercase tracking-[0.2em]">
            Authorized Access
          </p>
        </div>
        {children}
      </div>
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get("from") || "/";
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setError("Invalid password");
      return;
    }
    startTransition(() => {
      router.replace(from);
      router.refresh();
    });
  }

  return (
    <LoginShell>
      <form
        onSubmit={submit}
        className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 backdrop-blur"
      >
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-zinc-500">
            Password
          </span>
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-zinc-800 bg-black/60 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-[#00d4ff]"
            placeholder="••••••••"
          />
        </label>
        {error && (
          <div className="rounded-lg border border-red-900/50 bg-red-950/40 px-3 py-2 text-xs text-red-400">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={pending || !password}
          className="w-full rounded-lg bg-[#00d4ff] px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-[#33dfff] disabled:opacity-40"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </LoginShell>
  );
}
