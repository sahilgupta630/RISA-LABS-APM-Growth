"use client";
import { useEffect, useRef, useState } from "react";
import { useApp, useData, send } from "@/components/app-context";
import { Card, Badge, Loading, PageHeader, Button, Stat, inputCls } from "@/components/ui";
import { fmtDate } from "@/lib/format";

interface Task { task_id: number; title: string; description: string | null; owner_id: string | null; due_date: string | null; status: string; priority: string; linked_type: string | null; linked_id: string | null; origin: string; created_by: string | null }
interface Decision { decision_id: number; campaign_name: string | null; decision: string; rationale: string | null; evidence: string | null; decided_on: string; origin: string }
const STATUSES = ["todo", "in_progress", "blocked", "done"];
const STATUS_LABEL: Record<string, string> = { todo: "To do", in_progress: "In progress", blocked: "Blocked", done: "Done" };
const STATUS_DOT: Record<string, string> = { todo: "bg-muted", in_progress: "bg-accent", blocked: "bg-bad", done: "bg-good" };
const PRIORITY_EDGE: Record<string, string> = { high: "#a83232", medium: "#b4501a", low: "#b7bfca" };
/** Compact control: the shared inputCls is full-width. */
const ctl = "rounded-md border border-line bg-panel px-2 py-1 text-xs outline-none focus:border-accent";
const plusDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };

function NewTask({ onDone }: { onDone: () => void }) {
  const { meta, asOf, isAdmin, user } = useApp();
  const [f, setF] = useState({ title: "", owner_id: "", due_date: asOf, priority: "medium", linked: "" });
  const ownerOpts = isAdmin ? meta?.owners ?? [] : meta?.owners.filter((o) => o.owner_id === user?.owner_id) ?? [];
  const [err, setErr] = useState<string | null>(null);
  const linkOpts = [
    ...(meta?.campaigns.map((c) => ({ v: `campaign:${c.id}`, l: `Campaign · ${c.name}` })) ?? []),
    ...(meta?.opportunities.map((o) => ({ v: `opportunity:${o.id}`, l: `Deal · ${o.brand_name}` })) ?? []),
  ];
  const add = async () => {
    if (f.title.trim().length < 3) return;
    const [lt, lid] = f.linked ? f.linked.split(":") : [null, null];
    try {
      await send("/api/tasks", "POST", { title: f.title.trim(), owner_id: f.owner_id || null, due_date: f.due_date || null, priority: f.priority, linked_type: lt, linked_id: lid });
      setF({ ...f, title: "", linked: "" }); setErr(null); onDone();
    } catch (e) { setErr(String(e)); }
  };
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input className={`${inputCls} flex-1 py-2`} placeholder="Add a task, e.g. “Follow up with Aster Active on the proposal”" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <Button variant="primary" disabled={f.title.trim().length < 3} onClick={add}>Add task</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted">Owner</span>
        <select className={ctl} value={f.owner_id} onChange={(e) => setF({ ...f, owner_id: e.target.value })}><option value="">{isAdmin ? "Unassigned" : "Me"}</option>{ownerOpts.map((o) => <option key={o.owner_id} value={o.owner_id}>{o.owner_name}</option>)}</select>
        <span className="ml-2 text-muted">Due</span>
        <input type="date" className={ctl} value={f.due_date} onChange={(e) => setF({ ...f, due_date: e.target.value })} />
        <span className="ml-2 text-muted">Priority</span>
        <select className={ctl} value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })}>{["high", "medium", "low"].map((p) => <option key={p}>{p}</option>)}</select>
        <span className="ml-2 text-muted">Link</span>
        <select className={`${ctl} max-w-[240px]`} value={f.linked} onChange={(e) => setF({ ...f, linked: e.target.value })}><option value="">None</option>{linkOpts.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
      </div>
      {err && <div className="text-xs text-bad">{err}</div>}
    </div>
  );
}

export default function Tasks() {
  const { asOf, refresh, ownerName, meta, isAdmin, user, canEditTask } = useApp();
  const { data: tasks, error } = useData<Task[]>(() => "/api/tasks");
  const { data: decisions } = useData<Decision[]>(() => "/api/decisions");
  const [view, setView] = useState<"board" | "list">("board");
  const [ownerF, setOwnerF] = useState("");
  const defaulted = useRef(false);
  useEffect(() => {
    if (user && !defaulted.current) { defaulted.current = true; if (!isAdmin && user.owner_id) setOwnerF(user.owner_id); }
  }, [user, isAdmin]);
  if (!tasks) return <Loading error={error} />;
  const shown = tasks.filter((t) => !ownerF || t.owner_id === ownerF);
  const patch = async (id: number, body: Partial<Task>) => { await send(`/api/tasks/${id}`, "PATCH", body); refresh(); };
  const link = (t: Task) => !t.linked_id ? null : t.linked_type === "campaign" ? meta?.campaigns.find((c) => c.id === t.linked_id)?.name ?? t.linked_id : meta?.opportunities.find((o) => o.id === t.linked_id)?.brand_name ?? t.linked_id;
  const overdue = (t: Task) => t.status !== "done" && !!t.due_date && t.due_date < asOf;

  const soon = (t: Task) => t.status !== "done" && !!t.due_date && t.due_date >= asOf && t.due_date <= plusDays(asOf, 7);
  const open = shown.filter((t) => t.status !== "done");

  const TaskCard = ({ t }: { t: Task }) => (
    <div className={`card-shadow rounded-xl border border-line border-l-[3px] bg-panel p-3 ${t.status === "done" ? "opacity-70" : ""}`} style={{ borderLeftColor: PRIORITY_EDGE[t.priority] ?? "#b7bfca" }}>
      <div className="flex items-start justify-between gap-2">
        <span className={`text-sm font-semibold leading-snug ${t.status === "done" ? "line-through decoration-muted" : ""}`}>{t.title}</span>
        <Badge value={t.priority} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="flex items-center gap-1 text-muted">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-nav text-[9px] font-bold text-nav-ink">{ownerName(t.owner_id).split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
          {ownerName(t.owner_id).split(" ")[0]}
        </span>
        <span className={`rounded-full px-2 py-0.5 font-medium ${overdue(t) ? "bg-bad-soft text-bad" : soon(t) ? "bg-orange-soft text-orange" : "bg-panel-2 text-muted"}`}>{t.due_date ? `${overdue(t) ? "overdue · " : ""}${fmtDate(t.due_date)}` : "no due date"}</span>
        {link(t) && <span className="max-w-[200px] truncate rounded-full bg-accent-soft px-2 py-0.5 text-accent">↳ {link(t)}</span>}
        {t.origin === "copilot" && <span className="rounded-full bg-nav px-2 py-0.5 text-nav-ink">✦ Copilot</span>}
      </div>
      {canEditTask(t) && <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5">
        <select className={ctl} value={t.status} onChange={(e) => patch(t.task_id, { status: e.target.value })} aria-label="Status">{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
        {isAdmin && <select className={`${ctl} max-w-[130px]`} value={t.owner_id ?? ""} onChange={(e) => patch(t.task_id, { owner_id: e.target.value || null })} aria-label="Owner"><option value="">Unassigned</option>{meta?.owners.map((o) => <option key={o.owner_id} value={o.owner_id}>{o.owner_name}</option>)}</select>}
        <input type="date" className={ctl} value={t.due_date ?? ""} onChange={(e) => patch(t.task_id, { due_date: e.target.value || null })} aria-label="Due date" />
        <Button variant="ghost" className="ml-auto px-1.5 py-0.5 text-xs text-muted" title="Delete task" onClick={async () => { await send(`/api/tasks/${t.task_id}`, "DELETE"); refresh(); }}>✕</Button>
      </div>}
      {t.created_by && <div className="mt-1.5 text-[10px] text-muted">added by @{t.created_by}</div>}
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tasks & decisions"
        desc={`Execution tracker for the sponsorship team. "Overdue" is judged against the selected date (${fmtDate(asOf)}). Tasks proposed by the Copilot appear here once you confirm them.`}
        right={
          <div className="flex gap-2">
            <select className={`${inputCls} w-auto`} value={ownerF} onChange={(e) => setOwnerF(e.target.value)}><option value="">All owners</option>{meta?.owners.map((o) => <option key={o.owner_id} value={o.owner_id}>{o.owner_name}{o.owner_id === user?.owner_id ? " (me)" : ""}</option>)}</select>
            <Button className="whitespace-nowrap" onClick={() => setView(view === "board" ? "list" : "board")}>{view === "board" ? "List view" : "Board view"}</Button>
          </div>
        }
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Open tasks" value={open.length} sub={`${shown.filter((t) => t.status === "in_progress").length} in progress · ${shown.filter((t) => t.status === "blocked").length} blocked`} />
        <Stat label="Overdue" value={open.filter(overdue).length} sub={`as of ${fmtDate(asOf)}`} tone={open.filter(overdue).length ? "bad" : "good"} />
        <Stat label="Due in 7 days" value={open.filter(soon).length} sub="needs attention this week" tone={open.filter(soon).length ? "warn" : undefined} />
        <Stat label="Done" value={shown.filter((t) => t.status === "done").length} sub={`${shown.filter((t) => t.origin === "copilot").length} created via the Copilot`} tone="good" progress={shown.length ? (shown.filter((t) => t.status === "done").length / shown.length) * 100 : null} />
      </div>
      <Card><NewTask onDone={refresh} /></Card>
      {view === "board" ? (
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {STATUSES.map((st) => {
            const col = shown.filter((t) => t.status === st);
            return (
              <div key={st} className="rounded-2xl bg-panel-2/70 p-2">
                <div className="mb-2 flex items-center justify-between px-1.5 pt-1 text-xs">
                  <span className="flex items-center gap-1.5 font-semibold"><span className={`h-2 w-2 rounded-full ${STATUS_DOT[st]}`} />{STATUS_LABEL[st]}</span>
                  <span className="num rounded-full bg-panel px-2 py-0.5 text-muted">{col.length}</span>
                </div>
                <div className="space-y-2">
                  {!col.length && <div className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-muted">Nothing here</div>}
                  {col.map((t) => <TaskCard key={t.task_id} t={t} />)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted"><tr className="border-b border-line">{["#", "Task", "Owner", "Due", "Priority", "Status", "Linked", "Origin"].map((h) => <th key={h} className="px-2 py-2 font-medium">{h}</th>)}</tr></thead>
            <tbody>{shown.map((t) => (
              <tr key={t.task_id} className="border-b border-line last:border-0">
                <td className="num px-2 py-2 text-muted">{t.task_id}</td><td className="px-2">{t.title}</td><td className="px-2">{ownerName(t.owner_id)}</td>
                <td className={`num px-2 ${overdue(t) ? "text-bad" : ""}`}>{fmtDate(t.due_date)}</td><td className="px-2"><Badge value={t.priority} /></td><td className="px-2"><Badge value={t.status} /></td><td className="px-2 text-xs">{link(t) ?? "–"}</td><td className="px-2 text-xs">{t.origin}</td>
              </tr>))}</tbody>
          </table>
        </Card>
      )}
      <Card title="Decision log" subtitle={isAdmin ? "Scale / change / stop calls with the evidence at the time. Log from the Campaigns page or via the Copilot." : "Scale / change / stop calls made by the growth lead (admin), with the evidence at the time."}>
        {!decisions?.length ? <p className="text-sm text-muted">No decisions logged yet.</p> : (
          <ul className="space-y-2">{decisions.map((d) => (
            <li key={d.decision_id} className="rounded-xl border border-line border-l-[3px] p-3 text-sm" style={{ borderLeftColor: d.decision === "scale" ? "#22895a" : d.decision === "stop" ? "#a83232" : d.decision === "change" ? "#b4501a" : "#b7bfca" }}>
              <div className="flex items-center gap-2"><Badge value={d.decision === "scale" ? "scale" : d.decision === "stop" ? "stop" : d.decision === "change" ? "change" : "hold"} label={d.decision.toUpperCase()} /><span className="font-medium">{d.campaign_name ?? "General"}</span><span className="text-xs text-muted">{fmtDate(d.decided_on)} · {d.origin}</span></div>
              {d.rationale && <p className="mt-1">{d.rationale}</p>}
              {d.evidence && <p className="mt-0.5 text-xs text-muted">Evidence: {d.evidence}</p>}
            </li>))}</ul>
        )}
      </Card>
    </div>
  );
}
