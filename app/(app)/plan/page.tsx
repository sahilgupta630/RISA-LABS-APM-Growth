"use client";
import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp, useData, send } from "@/components/app-context";
import { Card, Stat, Tag, Badge, Button, Loading, PageHeader } from "@/components/ui";
import { inr, pct, fmtDate } from "@/lib/format";
import { runModel, DEFAULT_INPUTS, LANES, LANE_INFO, BET_STATUSES, type PlanView, type PlanInputs, type Scenario } from "@/lib/plan";

/** Compact numeric input (the shared inputCls is full-width). */
const numCls = "num rounded-md border border-line bg-panel px-2 py-0.5 text-right text-sm outline-none focus:border-accent";
const selCls = "rounded-md border border-line bg-panel px-1.5 py-0.5 text-xs outline-none focus:border-accent";
const FLAG_LABEL: Record<string, string> = { above_actual: "aggressive", below_actual: "conservative", in_line: "in line", thin_evidence: "thin evidence" };

function NumIn({ value, onChange, disabled, step = 1, w = "w-20" }: { value: number; onChange: (v: number) => void; disabled?: boolean; step?: number; w?: string }) {
  if (disabled) return <span className="num">{value.toLocaleString("en-IN")}</span>;
  return <input type="number" step={step} className={`${numCls} ${w}`} value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(Number(e.target.value))} />;
}

/** Target model: last year's actual next to each assumption, editable base/stretch, live preview before saving. */
function TargetModel({ p }: { p: PlanView }) {
  const { isAdmin, refresh } = useApp();
  const [draft, setDraft] = useState<Record<Scenario, PlanInputs>>({ base: p.scenarios.base.inputs, stretch: p.scenarios.stretch.inputs });
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => setDraft({ base: p.scenarios.base.inputs, stretch: p.scenarios.stretch.inputs }), [p]);
  const out = useMemo(() => ({ base: runModel(draft.base), stretch: runModel(draft.stretch) }), [draft]);
  const dirty = (sc: Scenario) => Object.keys(draft[sc]).some((k) => draft[sc][k] !== p.scenarios[sc].inputs[k]);
  const set = (sc: Scenario, k: string, v: number) => setDraft((d) => ({ ...d, [sc]: { ...d[sc], [k]: v } }));
  const save = async (sc: Scenario, values: PlanInputs) => {
    setMsg(null);
    try {
      const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => v !== p.scenarios[sc].inputs[k]));
      if (!Object.keys(changed).length) return;
      await send("/api/plan", "POST", { scenario: sc, values: changed });
      setMsg(`Saved ${sc} plan.`);
      refresh();
    } catch (e) { setMsg(String(e)); }
  };
  const cal = p.calibration;
  const flag = (c: { flag: string; text: string }) => <span title={c.text}><Badge value={c.flag} label={FLAG_LABEL[c.flag]} /></span>;

  return (
    <Card
      title="Target model: how high can we aim?"
      subtitle={<>Cash collected before the fest. {p.formula}. Grey column = last year&apos;s ACTUAL from the data (as of {fmtDate(p.as_of)}); base and stretch are assumptions, flagged against it.</>}
      right={<Tag kind="assumption" />}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-line">
              <th className="px-2 py-2 font-medium">Lane / input</th>
              <th className="bg-panel-2 px-2 py-2 text-right font-medium">Last year (actual)</th>
              <th className="px-2 py-2 text-right font-medium">Base</th>
              <th className="px-2 py-2 font-medium" />
              <th className="px-2 py-2 text-right font-medium">Stretch</th>
              <th className="px-2 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {LANES.map((l) => {
              const c = cal.lanes.find((x) => x.lane === l)!;
              const lb = out.base.lanes.find((x) => x.lane === l)!, ls = out.stretch.lanes.find((x) => x.lane === l)!;
              return (
                <Fragment key={l}>
                  <tr className="border-t border-line">
                    <td colSpan={6} className="px-2 pt-3 pb-1"><span className="font-semibold">{LANE_INFO[l].label}</span> <span className="text-xs text-muted">· {c.source_note}</span></td>
                  </tr>
                  <tr>
                    <td className="px-2 py-1 text-muted">Prospects (brands)</td>
                    <td className="num bg-panel-2 px-2 text-right">{c.last_year.brands_reached} reached</td>
                    <td className="px-2 text-right"><NumIn value={draft.base[`${l}.prospects`]} onChange={(v) => set("base", `${l}.prospects`, v)} disabled={!isAdmin} /></td><td />
                    <td className="px-2 text-right"><NumIn value={draft.stretch[`${l}.prospects`]} onChange={(v) => set("stretch", `${l}.prospects`, v)} disabled={!isAdmin} /></td><td />
                  </tr>
                  {c.rates.map((r) => (
                    <tr key={r.key}>
                      <td className="px-2 py-1 text-muted">{r.label} %</td>
                      <td className="num bg-panel-2 px-2 text-right">{pct(r.actual_pct)} <span className="text-xs text-muted">({r.actual_fraction})</span></td>
                      <td className="px-2 text-right"><NumIn value={draft.base[r.key]} onChange={(v) => set("base", r.key, v)} disabled={!isAdmin} w="w-16" /></td>
                      <td className="px-1">{flag(r.base_check)}</td>
                      <td className="px-2 text-right"><NumIn value={draft.stretch[r.key]} onChange={(v) => set("stretch", r.key, v)} disabled={!isAdmin} w="w-16" /></td>
                      <td className="px-1">{flag(r.stretch_check)}</td>
                    </tr>
                  ))}
                  <tr className="text-xs">
                    <td className="px-2 py-1 text-muted">→ signed deals</td>
                    <td className="num bg-panel-2 px-2 text-right">{c.last_year.signed}</td>
                    <td className="num px-2 text-right font-semibold">{lb.signed}</td><td />
                    <td className="num px-2 text-right font-semibold">{ls.signed}</td><td />
                  </tr>
                </Fragment>
              );
            })}
            <tr className="border-t border-line"><td colSpan={6} className="px-2 pt-3 pb-1 font-semibold">Deal economics</td></tr>
            <tr>
              <td className="px-2 py-1 text-muted">Cash share of signed deals %</td>
              <td className="num bg-panel-2 px-2 text-right">{pct(cal.deal_economics.cash_share_pct.actual)} <span className="text-xs text-muted">({cal.deal_economics.cash_deals}/{cal.deal_economics.confirmed_deals})</span></td>
              <td className="px-2 text-right"><NumIn value={draft.base.cash_share_pct} onChange={(v) => set("base", "cash_share_pct", v)} disabled={!isAdmin} w="w-16" /></td><td />
              <td className="px-2 text-right"><NumIn value={draft.stretch.cash_share_pct} onChange={(v) => set("stretch", "cash_share_pct", v)} disabled={!isAdmin} w="w-16" /></td><td />
            </tr>
            <tr>
              <td className="px-2 py-1 text-muted">Average cash deal ₹</td>
              <td className="num bg-panel-2 px-2 text-right">{inr(cal.deal_economics.avg_cash_deal_inr.actual)}</td>
              <td className="px-2 text-right"><NumIn value={draft.base.avg_cash_deal_inr} onChange={(v) => set("base", "avg_cash_deal_inr", v)} disabled={!isAdmin} step={5000} w="w-28" /></td><td />
              <td className="px-2 text-right"><NumIn value={draft.stretch.avg_cash_deal_inr} onChange={(v) => set("stretch", "avg_cash_deal_inr", v)} disabled={!isAdmin} step={5000} w="w-28" /></td><td />
            </tr>
            <tr>
              <td className="px-2 py-1 text-muted">Collected before the fest %</td>
              <td className="num bg-panel-2 px-2 text-right" title={cal.deal_economics.collection.note ?? ""}>{cal.deal_economics.collection.actual_pct == null || !cal.deal_economics.collection.cash_logged_inr ? "no receipts" : pct(cal.deal_economics.collection.actual_pct)}</td>
              <td className="px-2 text-right"><NumIn value={draft.base.collection_pct} onChange={(v) => set("base", "collection_pct", v)} disabled={!isAdmin} w="w-16" /></td><td />
              <td className="px-2 text-right"><NumIn value={draft.stretch.collection_pct} onChange={(v) => set("stretch", "collection_pct", v)} disabled={!isAdmin} w="w-16" /></td><td />
            </tr>
            <tr className="border-t-2 border-line">
              <td className="px-2 py-2 font-semibold">Signed deals</td>
              <td className="num bg-panel-2 px-2 text-right">{cal.deal_economics.confirmed_deals}</td>
              <td className="num px-2 text-right font-semibold">{out.base.totals.signed}</td><td />
              <td className="num px-2 text-right font-semibold">{out.stretch.totals.signed}</td><td />
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">Cash contracted</td>
              <td className="num bg-panel-2 px-2 text-right">{inr(cal.deal_economics.cash_confirmed_value_inr)}</td>
              <td className="num px-2 text-right">{inr(out.base.totals.cash_contracted_inr)}</td><td />
              <td className="num px-2 text-right">{inr(out.stretch.totals.cash_contracted_inr)}</td><td />
            </tr>
            <tr>
              <td className="px-2 py-1 font-semibold">Cash collected before the fest</td>
              <td className="num bg-panel-2 px-2 text-right">{inr(cal.deal_economics.collection.cash_logged_inr)} logged</td>
              <td className="num px-2 text-right text-lg font-semibold text-accent">{inr(out.base.totals.cash_collected_inr)}</td><td />
              <td className="num px-2 text-right text-lg font-semibold text-good">{inr(out.stretch.totals.cash_collected_inr)}</td><td />
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">
        Flags compare each assumption with last year&apos;s actual rate: <b>aggressive</b> = more than 5 pts above it (needs a reason), <b>conservative</b> = more than 5 pts below, <b>thin evidence</b> = fewer than 5 in last year&apos;s sample. Hover a flag for detail.
        {cal.deal_economics.collection.note && <> {cal.deal_economics.collection.note}</>}
      </p>
      {isAdmin && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(["base", "stretch"] as const).map((sc) => (
            <Button key={sc} variant={dirty(sc) ? "primary" : "default"} disabled={!dirty(sc)} onClick={() => save(sc, draft[sc])}>Save {sc}</Button>
          ))}
          {(dirty("base") || dirty("stretch")) && <Button variant="ghost" onClick={() => setDraft({ base: p.scenarios.base.inputs, stretch: p.scenarios.stretch.inputs })}>Discard edits</Button>}
          <Button variant="ghost" onClick={() => setDraft({ base: { ...DEFAULT_INPUTS.base }, stretch: { ...DEFAULT_INPUTS.stretch } })}>Load slide defaults</Button>
          {(dirty("base") || dirty("stretch")) && <span className="text-xs text-warn">Preview only: totals above show your unsaved edits.</span>}
          {msg && <span className="text-xs text-muted">{msg}</span>}
        </div>
      )}
    </Card>
  );
}

function BetRow({ b, owners }: { b: PlanView["bets"][number]; owners: { owner_id: string; owner_name: string }[] }) {
  const { isAdmin, refresh } = useApp();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const upd = async (patch: Record<string, unknown>) => {
    setErr(null);
    try { await send("/api/plan/bets", "POST", { bet_id: b.bet_id, ...patch }); refresh(); } catch (e) { setErr(String(e)); }
  };
  const inactive = b.status === "stopped" || b.status === "paused";
  return (
    <>
      <tr className={`border-t border-line align-top ${inactive ? "opacity-60" : ""}`}>
        <td className="num px-2 py-2 text-lg font-semibold">{b.rank}</td>
        <td className="min-w-[250px] px-2 py-2">
          <button className="text-left font-medium hover:underline" onClick={() => setOpen(!open)}>{b.bet_id} · {b.name} <span className="text-xs text-muted">{open ? "▴" : "▾"}</span></button>
          <div className="text-xs text-muted">{b.concept}</div>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {b.evidence.map((e) => (
              <span key={e.campaign_id} className="flex items-center gap-1" title={e.status_reason}>
                <Badge value={e.status} /> {e.campaign_name}: {e.confirmed}/{e.opportunities} signed
              </span>
            ))}
            {b.live_kpi && (
              <span className="flex items-center gap-1">
                <Badge value={b.live_kpi.meets_kpi ? "scale" : "change"} label={b.live_kpi.meets_kpi ? "meets KPI" : "below KPI"} /> Last year&apos;s avg cash deal {inr(b.live_kpi.value_inr)} vs ₹1.2L target
              </span>
            )}
          </div>
        </td>
        <td className="num px-2 py-2 text-right"><span className="whitespace-nowrap">{inr(b.base_inr)} → {inr(b.stretch_inr)}</span><div className="ml-auto max-w-[130px] text-[11px] text-muted">{b.contribution_note}</div></td>
        <td className="px-2 py-2 text-right">
          {isAdmin ? <input type="number" step={0.1} min={0} max={1} className={`${numCls} w-14`} defaultValue={b.confidence} key={`c${b.confidence}`} onBlur={(e) => Number(e.target.value) !== b.confidence && upd({ confidence: Number(e.target.value) })} /> : <span className="num">{b.confidence}</span>}
        </td>
        <td className="px-2 py-2 text-right">
          {isAdmin ? <input type="number" step={1} min={1} className={`${numCls} w-12`} defaultValue={b.team_weeks} key={`w${b.team_weeks}`} onBlur={(e) => Number(e.target.value) !== b.team_weeks && upd({ team_weeks: Number(e.target.value) })} /> : <span className="num">{b.team_weeks}</span>}
        </td>
        <td className="num px-2 py-2 text-right font-semibold" title={b.score_formula}>{b.score.toFixed(1)}</td>
        <td className="px-2 py-2">
          {isAdmin ? (
            <select className={selCls} value={b.status} onChange={(e) => upd({ status: e.target.value })}>{BET_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          ) : <Badge value={b.status} />}
        </td>
        <td className="px-2 py-2">
          {isAdmin ? (
            <select className={selCls} value={b.owner_id ?? ""} onChange={(e) => upd({ owner_id: e.target.value || null })}>
              <option value="">Unassigned</option>{owners.map((o) => <option key={o.owner_id} value={o.owner_id}>{o.owner_name}</option>)}
            </select>
          ) : <span className="text-xs">{b.owner_name ?? "Unassigned"}</span>}
        </td>
      </tr>
      {open && (
        <tr className="bg-panel-2 text-xs">
          <td />
          <td colSpan={7} className="px-2 py-3">
            <div className="grid gap-3 md:grid-cols-3">
              <div><div className="font-semibold">Why it can work</div><p>{b.why}</p><p className="mt-1 text-muted">Confidence basis: {b.confidence_basis}</p></div>
              <div><div className="font-semibold">Budget · timeline · test</div><p>{b.budget} · {b.timeline}</p><p className="mt-1">{b.test}</p><p className="mt-1 text-muted">KPIs: {b.kpis}</p></div>
              <div>
                <div className="font-semibold">Critical variable</div><p>{b.critical_variable}</p>
                <p className="mt-1 text-muted">Early signal (by week 3): {b.early_signal}</p>
              </div>
            </div>
            <div className="mt-3 grid gap-2 md:grid-cols-3">
              <div className="rounded-lg bg-good-soft p-2"><b className="text-good">Scale if</b> {b.scale_if}</div>
              <div className="rounded-lg bg-warn-soft p-2"><b className="text-warn">Change if</b> {b.change_if}</div>
              <div className="rounded-lg bg-bad-soft p-2"><b className="text-bad">Stop if</b> {b.stop_if}</div>
            </div>
            {b.updated_by && <p className="mt-2 text-muted">Last changed by @{b.updated_by} on {fmtDate(b.updated_at)}.</p>}
          </td>
        </tr>
      )}
      {err && <tr><td colSpan={8} className="px-2 text-xs text-bad">{err}</td></tr>}
    </>
  );
}

export default function GrowthPlan() {
  const { meta, isAdmin } = useApp();
  const { data: p, error } = useData<PlanView>((d) => `/api/plan?asOf=${d}`);
  if (!p || !meta) return <Loading error={error} />;
  const b = p.scenarios.base.totals, s = p.scenarios.stretch.totals;
  const ck = p.bet_checks;
  const aggressive = p.calibration.lanes.flatMap((l) => l.rates.filter((r) => r.base_check.flag === "above_actual").map((r) => `${l.label} ${r.label.toLowerCase()}`));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Growth Plan"
        desc={<>The strategy (Part 1) as live data: our cash target for the next festival, every assumption checked against last year&apos;s actuals, and the five bets ranked by a live score. {isAdmin ? "Edit any input and the totals update before you save." : "Read-only: the admin edits the plan."} Ask the Copilot &quot;what if our warm win rate is 50%?&quot;.</>}
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-5">
        <Stat label="Base: cash collected" value={inr(b.cash_collected_inr)} sub={`${b.signed} signed deals · commit`} tag={<Tag kind="assumption" />} />
        <Stat label="Stretch: cash collected" value={inr(s.cash_collected_inr)} sub={`${s.signed} signed deals · aim`} tone="good" tag={<Tag kind="assumption" />} />
        <Stat label="Last year: cash deals confirmed" value={inr(p.last_year.cash_confirmed_value_inr)} sub={`${inr(p.last_year.cash_logged_inr)} cash receipts logged`} tag={<Tag kind="source" />} />
        <Stat label="Cash per signed deal (base)" value={inr(b.cash_collected_per_signed_deal_inr)} sub="cash share × avg deal × collection" />
        <Stat label="Capacity check (base)" value={<>{b.proposals_per_owner_4_owners}<span className="text-base text-muted"> proposals/owner</span></>} sub={`${b.proposals} proposals across 4 owners`} />
      </div>

      {aggressive.length > 0 && (
        <div className="rounded-xl border border-warn bg-warn-soft p-3 text-sm">
          <b className="text-warn">Assumptions above last year&apos;s actuals (base):</b> {aggressive.join(", ")}. Each needs a reason (a new offer or channel), or a lower number.
        </div>
      )}

      <TargetModel p={p} />

      <Card
        title="Where we place our bets: five ranked"
        subtitle={<>{p.prioritisation} Click a bet for its test plan and scale / change / stop thresholds. Evidence = last year&apos;s campaign that each bet builds on, rated live by the <Link href="/campaigns" className="text-accent underline">campaign rules</Link>.</>}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-line">
                {["#", "Bet · live evidence from last year", "₹ collected base → stretch", "Confidence", "Team-weeks", "Score", "Status", "Owner"].map((h) => <th key={h} className={`px-2 py-2 font-medium ${["₹ collected base → stretch", "Confidence", "Team-weeks", "Score"].includes(h) ? "text-right" : ""}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>{p.bets.map((x) => <BetRow key={x.bet_id} b={x} owners={meta.owners} />)}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">
          Check: bets B2-B5 add up to {inr(ck.lane_bets_base_inr)} base / {inr(ck.lane_bets_stretch_inr)} stretch, against the model&apos;s {inr(ck.model_base_inr)} / {inr(ck.model_stretch_inr)}. {ck.note}
          {ck.paused_or_stopped.length > 0 && <b className="text-warn"> Paused or stopped: {ck.paused_or_stopped.map((x) => `${x.bet_id} (${inr(x.base_inr_at_risk)} base at risk)`).join(", ")}.</b>}
        </p>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card title="What we won't do" subtitle="Deprioritised on last year's evidence">
          <ul className="list-disc space-y-1 pl-5 text-sm">{p.rejected.map((r) => <li key={r}>{r}</li>)}</ul>
        </Card>
        <Card title="Guardrail" subtitle="Programme-level rule">
          <p className="text-sm">If under 50% of contracted cash is in four weeks before the fest, the whole team switches to collections. Track it on <Link href="/pipeline" className="text-accent underline">Pipeline &amp; Cash</Link>: confirmed value vs cash receipts logged.</p>
        </Card>
      </div>
    </div>
  );
}
