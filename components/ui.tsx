"use client";
import type { ReactNode, ButtonHTMLAttributes } from "react";
import { usePathname } from "next/navigation";

export function Card({ title, subtitle, right, children, className = "" }: { title?: ReactNode; subtitle?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card-shadow rise-in rounded-2xl border border-line/80 bg-panel p-5 ${className}`}>
      {(title || right) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-display text-[17px] font-semibold tracking-tight">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs leading-relaxed text-muted">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

/**
 * KPI tile. `progress` (0-100) draws a bar toward a goal; `tone` colours the number and the bar.
 */
export function Stat({ label, value, sub, tone, tag, progress }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "warn" | "bad"; tag?: ReactNode; progress?: number | null }) {
  const color = tone === "good" ? "text-good" : tone === "warn" ? "text-warn" : tone === "bad" ? "text-bad" : "text-ink";
  const bar = tone === "good" ? "bg-good" : tone === "warn" ? "bg-orange" : tone === "bad" ? "bg-bad" : "bg-accent";
  return (
    <div className="card-shadow rise-in flex flex-col rounded-2xl border border-line/80 bg-panel px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted">{label}</span>
        {tag}
      </div>
      <div className={`num mt-2 whitespace-nowrap font-display text-[32px] font-semibold leading-none tracking-tight ${color}`}>{value}</div>
      {progress != null && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-panel-2">
          <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(2, Math.min(100, progress))}%` }} />
        </div>
      )}
      {sub && <div className="mt-2 text-xs leading-snug text-muted">{sub}</div>}
    </div>
  );
}

const STATUS: Record<string, string> = {
  scale: "bg-good-soft text-good", keep: "bg-accent-soft text-accent", change: "bg-warn-soft text-warn", stop: "bg-bad-soft text-bad", too_early: "bg-panel-2 text-muted",
  partner_confirmed: "bg-good-soft text-good", lost: "bg-bad-soft text-bad", withdrawn: "bg-bad-soft text-bad", negotiating: "bg-accent-soft text-accent", proposal_sent: "bg-accent-soft text-accent",
  todo: "bg-panel-2 text-muted", in_progress: "bg-accent-soft text-accent", blocked: "bg-bad-soft text-bad", done: "bg-good-soft text-good",
  high: "bg-bad-soft text-bad", medium: "bg-warn-soft text-warn", low: "bg-panel-2 text-muted", hold: "bg-panel-2 text-muted",
  planned: "bg-panel-2 text-muted", testing: "bg-accent-soft text-accent", scaling: "bg-good-soft text-good", paused: "bg-warn-soft text-warn", stopped: "bg-bad-soft text-bad",
  above_actual: "bg-orange-soft text-orange", below_actual: "bg-good-soft text-good", in_line: "bg-panel-2 text-muted", thin_evidence: "bg-panel-2 text-muted",
};
export function Badge({ value, label }: { value: string; label?: string }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS[value] ?? "bg-panel-2 text-muted"}`}>{label ?? value.replace(/_/g, " ")}</span>;
}

/** Where a number comes from: source data, simulated assumption, app-entered, or derived assumption. */
export function Tag({ kind }: { kind: "source" | "simulated" | "assumption" | "app" }) {
  const m = { source: ["Source", "bg-panel-2 text-muted"], simulated: ["Simulated", "bg-orange-soft text-orange"], assumption: ["Assumption", "bg-orange-soft text-orange"], app: ["App data", "bg-accent-soft text-accent"] }[kind];
  return <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${m[1]}`}>{m[0]}</span>;
}

export function Button({ variant = "default", className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "primary" | "ghost" | "danger" }) {
  const v = {
    default: "border border-line bg-panel hover:border-ink/30 hover:bg-panel-2",
    primary: "bg-nav text-nav-ink shadow-sm hover:bg-nav-2",
    ghost: "hover:bg-panel-2",
    danger: "border border-line text-bad hover:bg-bad-soft",
  }[variant];
  return <button {...p} className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition disabled:opacity-50 ${v} ${className}`} />;
}

export const inputCls = "w-full rounded-lg border border-line bg-panel px-2.5 py-1.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15";

export function Loading({ error }: { error?: string | null }) {
  if (error) return <div className="p-6 text-sm text-bad">Error: {error}</div>;
  return (
    <div className="space-y-4 p-1" aria-label="Loading">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-panel-2" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-panel-2" />)}</div>
      <div className="h-64 animate-pulse rounded-2xl bg-panel-2" />
    </div>
  );
}

/** The brief's own framework labels each page: Measure, Decide, Diagnose, Execute. */
const EYEBROW: Record<string, string> = {
  "/": "Measure · team overview",
  "/plan": "Decide · growth plan",
  "/campaigns": "Diagnose · campaigns",
  "/pipeline": "Execute · pipeline & cash",
  "/tasks": "Execute · tasks & decisions",
  "/me": "My work",
  "/data": "Sources & assumptions",
  "/admin": "Admin",
  "/account": "Account",
};

export function PageHeader({ title, desc, right, eyebrow }: { title: string; desc?: ReactNode; right?: ReactNode; eyebrow?: string }) {
  const path = usePathname();
  const eb = eyebrow ?? EYEBROW[path ?? ""] ?? null;
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eb && <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-orange">{eb}</p>}
        <h1 className="mt-1 font-display text-[30px] font-semibold leading-tight tracking-tight">{title}</h1>
        {desc && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted">{desc}</p>}
      </div>
      {right}
    </div>
  );
}
