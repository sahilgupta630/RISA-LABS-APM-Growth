"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AppProvider, useApp } from "./app-context";
import { Copilot } from "./copilot";
import { Button, inputCls } from "./ui";

/** Minimal line icons (24px grid, stroke = currentColor). */
const ICONS: Record<string, string> = {
  home: "M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01",
  chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  pipe: "M3 5h18l-7 8v6l-4 2v-8L3 5z",
  check: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9",
  data: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 7M22 21a6 6 0 0 0-4-5.6",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
};
function Icon({ name, className = "h-[18px] w-[18px]" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

type NavItem = { href: string; label: string; icon: string };
/** Grouped by the brief's framework: Measure → Decide → Diagnose → Execute. Admins land on the Command Center, members on their own dashboard. */
const NAV_ADMIN: { group: string; items: NavItem[] }[] = [
  { group: "Measure", items: [{ href: "/", label: "Command Center", icon: "home" }] },
  { group: "Decide", items: [{ href: "/plan", label: "Growth Plan", icon: "target" }] },
  { group: "Diagnose", items: [{ href: "/campaigns", label: "Campaigns", icon: "chart" }] },
  { group: "Execute", items: [{ href: "/pipeline", label: "Pipeline & Cash", icon: "pipe" }, { href: "/tasks", label: "Tasks & Decisions", icon: "check" }] },
  { group: "Team", items: [{ href: "/me", label: "Member dashboards", icon: "users" }, { href: "/admin", label: "Admin console", icon: "shield" }] },
  { group: "Reference", items: [{ href: "/data", label: "Data & Rules", icon: "data" }] },
];
const NAV_MEMBER: { group: string; items: NavItem[] }[] = [
  { group: "My work", items: [{ href: "/me", label: "My dashboard", icon: "user" }, { href: "/pipeline", label: "Pipeline & Cash", icon: "pipe" }, { href: "/tasks", label: "Tasks", icon: "check" }] },
  { group: "Team", items: [{ href: "/", label: "Team overview", icon: "home" }, { href: "/plan", label: "Growth Plan", icon: "target" }, { href: "/campaigns", label: "Campaigns", icon: "chart" }] },
  { group: "Reference", items: [{ href: "/data", label: "Data & Rules", icon: "data" }] },
];

function Brand() {
  return (
    <div className="px-5 pb-5 pt-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/risa-logo-light.png" alt="RISA Labs" className="h-5 w-auto" />
      <div className="mt-3 flex items-center gap-2">
        <span className="h-4 w-[3px] rounded-full bg-orange-light" />
        <div className="min-w-0">
          <div className="font-display text-[15px] font-semibold leading-tight text-nav-ink">Sponsor Growth Center</div>
          <div className="text-[11px] text-nav-muted">College fest · Mumbai</div>
        </div>
      </div>
    </div>
  );
}

function UserCard() {
  const { user, signOut } = useApp();
  if (!user) return null;
  return (
    <div className="m-3 rounded-xl bg-nav-2 p-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-light text-xs font-bold text-nav">{user.display_name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-nav-ink">{user.display_name}</div>
          <div className="text-[11px] text-nav-muted">{user.role === "admin" ? "Admin" : "Team member"} · @{user.username}</div>
        </div>
      </div>
      <div className="mt-2.5 flex gap-1">
        <Link href="/account" className="flex-1 rounded-md px-2 py-1 text-center text-xs text-nav-muted hover:bg-nav hover:text-nav-ink">Account</Link>
        <button onClick={signOut} className="flex-1 rounded-md px-2 py-1 text-xs text-nav-muted hover:bg-nav hover:text-nav-ink">Sign out</button>
      </div>
    </div>
  );
}

function DateBar() {
  const { asOf, setAsOf, meta } = useApp();
  if (!meta || !asOf) return <div className="h-8" />;
  const marks = [
    { d: "2025-02-15", l: "15 Feb" },
    { d: "2025-03-15", l: "Target revised" },
    { d: "2025-04-11", l: "Eve of fest" },
    { d: meta.history_end, l: "Latest" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted" htmlFor="asof">Data as of</label>
      <input id="asof" type="date" className={`${inputCls} w-auto py-1`} min={meta.history_start} max={meta.history_end} value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} />
      <div className="hidden rounded-lg border border-line bg-panel p-0.5 lg:flex">
        {marks.map((m) => (
          <button key={m.d} onClick={() => setAsOf(m.d)} className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${asOf === m.d ? "bg-nav text-nav-ink" : "text-muted hover:text-ink"}`}>{m.l}</button>
        ))}
      </div>
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { user, isAdmin, signOut } = useApp();
  const GROUPS = !user ? [] : isAdmin ? NAV_ADMIN : NAV_MEMBER;
  const NAV = GROUPS.flatMap((g) => g.items);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try { if (localStorage.getItem("sgc.copilot") === "closed" || window.innerWidth < 1024) setOpen(false); } catch {}
  }, []);
  const toggle = (v: boolean) => { setOpen(v); try { localStorage.setItem("sgc.copilot", v ? "open" : "closed"); } catch {} };

  return (
    <div className="flex h-dvh overflow-hidden">
      <nav className="hidden w-60 shrink-0 flex-col bg-nav md:flex">
        <Brand />
        <div className="flex-1 space-y-4 overflow-y-auto px-3">
          {GROUPS.map((g) => (
            <div key={g.group}>
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-nav-muted/80">{g.group}</div>
              <div className="space-y-0.5">
                {g.items.map((n) => {
                  const active = path === n.href;
                  return (
                    <Link key={n.href} href={n.href} className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-nav-2 font-medium text-nav-ink" : "text-nav-muted hover:bg-nav-2/60 hover:text-nav-ink"}`}>
                      {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-orange-light" />}
                      <Icon name={n.icon} className={`h-[18px] w-[18px] ${active ? "text-orange-light" : ""}`} />
                      {n.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="px-5 pt-3 text-[11px] leading-snug text-nav-muted/80">Source: CampusFest 2025 sponsor dataset (synthetic).</div>
        <UserCard />
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel/70 px-4 py-2.5 backdrop-blur md:px-8">
          <div className="flex gap-1 overflow-x-auto md:hidden">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className={`whitespace-nowrap rounded-md px-2 py-1 text-xs ${path === n.href ? "bg-accent-soft text-accent" : "text-muted"}`}>{n.label}</Link>
            ))}
          </div>
          <DateBar />
          <div className="flex items-center gap-2">
            {user && <button onClick={signOut} className="text-xs text-muted hover:text-ink md:hidden">Sign out</button>}
            {!open && <Button variant="primary" onClick={() => toggle(true)}>Ask Copilot</Button>}
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:px-8 md:py-7">{children}</main>
      </div>
      {open && (
        <div className="fixed inset-0 z-20 lg:static lg:z-auto lg:w-[400px] lg:shrink-0">
          <Copilot onClose={() => toggle(false)} />
        </div>
      )}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Frame>{children}</Frame>
    </AppProvider>
  );
}
