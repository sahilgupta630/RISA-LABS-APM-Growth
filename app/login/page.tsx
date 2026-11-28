"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { inputCls } from "@/components/ui";

function LoginForm() {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Sign-in failed");
      const next = params.get("next");
      // Only same-site relative paths, never an external URL.
      window.location.href = next && next.startsWith("/") && !next.startsWith("//") ? next : j.home;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card-shadow w-full max-w-sm rounded-2xl border border-line bg-panel p-7">
      <div className="mb-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/risa-logo-dark.png" alt="RISA Labs" className="mb-5 h-5 w-auto lg:hidden" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-orange">Sign in</p>
        <div className="mt-1 font-display text-2xl font-semibold tracking-tight">Welcome back</div>
        <div className="mt-1 text-sm text-muted">Run the sponsorship campaign from one place.</div>
      </div>
      <label className="mb-1 block text-xs font-medium text-muted" htmlFor="u">Username</label>
      <input id="u" className={inputCls} autoComplete="username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} />
      <label className="mb-1 mt-3 block text-xs font-medium text-muted" htmlFor="p">Password</label>
      <input id="p" type="password" className={inputCls} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <div role="alert" className="mt-3 rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{error}</div>}
      <button type="submit" disabled={busy || !username || !password} className="mt-5 w-full rounded-lg bg-nav px-3 py-2.5 text-sm font-semibold text-nav-ink transition hover:bg-nav-2 disabled:opacity-50">
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <div className="mt-5 border-t border-line pt-3 text-[11px] leading-relaxed text-muted">
        <div><span className="font-medium text-ink">Admin</span> (growth lead): full access, team dashboard, user management.</div>
        <div className="mt-1"><span className="font-medium text-ink">Team member</span>: personal dashboard; can update only their own deals and tasks.</div>
        <div className="mt-1">Demo accounts: <code>admin</code>, <code>riya</code>, <code>kabir</code>, <code>meera</code>, <code>nisha</code>. Passwords are in the README.</div>
      </div>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-bg lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-nav p-12 text-nav-ink lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-nav-2" aria-hidden />
        <div className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-orange/20" aria-hidden />
        <div className="relative flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/risa-logo-light.png" alt="RISA Labs" className="h-7 w-auto" />
          <span className="h-8 w-px bg-nav-muted/40" />
          <div>
            <div className="font-display text-lg font-semibold leading-tight">Sponsor Growth Center</div>
            <div className="text-xs text-nav-muted">College fest · Mumbai</div>
          </div>
        </div>
        <div className="relative">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-orange-light">Challenge B · sponsorship cash</p>
          <h1 className="mt-3 max-w-lg font-display text-[44px] font-semibold leading-[1.05] tracking-tight">Every rupee, from first email to cash in the bank.</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-nav-muted">Funnel analytics, a live growth plan, pipeline and tasks, and an AI analyst that answers from the team’s own data and asks before it changes anything.</p>
        </div>
        <div className="relative grid max-w-lg grid-cols-3 gap-3">
          {[["₹20.6L", "base target"], ["₹54.5L", "stretch"], ["24 / 28", "partners last year"]].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-nav-2 px-4 py-3">
              <div className="font-display text-xl font-semibold">{v}</div>
              <div className="text-[11px] text-nav-muted">{l}</div>
            </div>
          ))}
        </div>
      </aside>
      <div className="flex items-center justify-center p-4">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
