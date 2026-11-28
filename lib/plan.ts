/**
 * Growth Plan (Part 1, Slides 1-2) as live, editable data.
 *
 * - The TARGET MODEL turns per-lane funnel assumptions into cash collected before the fest:
 *   prospects × meeting rate × proposal rate × win rate = signed deals
 *   signed × cash share × average cash deal = cash contracted; × collection rate = cash collected.
 * - CALIBRATION puts last year's ACTUAL rate (from the live dataset, as of the selected date) next to every
 *   assumption, so evidence and assumptions are never mixed up.
 * - The FIVE BETS are ranked by a live score = stretch ₹L × confidence ÷ team-weeks, and each bet shows the
 *   live evidence from the campaign(s) it builds on, plus its scale / change / stop thresholds (Slide 3).
 *
 * Every number on the Growth Plan page and every plan number the Copilot quotes comes from computePlan().
 */
import type { Db } from "./db";
import type { Dataset } from "./data";
import { buildCtx, campaignTable, funnel } from "./metrics";

export const LANES = ["warm", "inbound", "outbound"] as const;
export type Lane = (typeof LANES)[number];
export const SCENARIOS = ["base", "stretch"] as const;
export type Scenario = (typeof SCENARIOS)[number];

export const LANE_INFO: Record<Lane, { label: string; campaigns: string[]; note: string }> = {
  warm: { label: "Warm referrals", campaigns: ["SC02", "SC05"], note: "Partner intros (SC02) + creator referrals (SC05)" },
  inbound: { label: "Inbound", campaigns: ["SC04"], note: "Partner interest form (SC04)" },
  outbound: { label: "Targeted outbound", campaigns: ["SC01", "SC03", "SC06"], note: "Last year's cold channels: email, LinkedIn, revival (SC01, SC03, SC06); brands reached are summed per campaign, so a brand touched by two cold campaigns counts twice" },
};

const RATE_KEYS = ["meet_pct", "proposal_pct", "win_pct"] as const;
type RateKey = (typeof RATE_KEYS)[number];
export const RATE_LABEL: Record<RateKey, string> = { meet_pct: "Meeting rate", proposal_pct: "Proposal rate", win_pct: "Win rate" };

/** Every editable input key, with validation bounds. */
export const PLAN_KEYS: Record<string, { label: string; min: number; max: number; unit: "count" | "pct" | "inr" }> = {
  ...Object.fromEntries(
    LANES.flatMap((l) => [
      [`${l}.prospects`, { label: `${LANE_INFO[l].label}: prospects`, min: 0, max: 5000, unit: "count" as const }],
      ...RATE_KEYS.map((r) => [`${l}.${r}`, { label: `${LANE_INFO[l].label}: ${RATE_LABEL[r].toLowerCase()}`, min: 0, max: 100, unit: "pct" as const }]),
    ]),
  ),
  cash_share_pct: { label: "Cash share of signed deals", min: 0, max: 100, unit: "pct" },
  avg_cash_deal_inr: { label: "Average cash deal", min: 0, max: 50_000_000, unit: "inr" },
  collection_pct: { label: "Collected before the fest", min: 0, max: 100, unit: "pct" },
};
export type PlanInputs = Record<string, number>;

/** Slide 1 defaults. Rates are last year's, discounted; cold gets a small capped test instead of last year's 0%. */
export const DEFAULT_INPUTS: Record<Scenario, PlanInputs> = {
  base: {
    "warm.prospects": 60, "warm.meet_pct": 70, "warm.proposal_pct": 70, "warm.win_pct": 65,
    "inbound.prospects": 35, "inbound.meet_pct": 65, "inbound.proposal_pct": 50, "inbound.win_pct": 75,
    "outbound.prospects": 60, "outbound.meet_pct": 15, "outbound.proposal_pct": 60, "outbound.win_pct": 15,
    cash_share_pct: 85, avg_cash_deal_inr: 100_000, collection_pct: 85,
  },
  stretch: {
    "warm.prospects": 90, "warm.meet_pct": 75, "warm.proposal_pct": 75, "warm.win_pct": 70,
    "inbound.prospects": 50, "inbound.meet_pct": 70, "inbound.proposal_pct": 55, "inbound.win_pct": 80,
    "outbound.prospects": 80, "outbound.meet_pct": 15, "outbound.proposal_pct": 60, "outbound.win_pct": 25,
    cash_share_pct: 90, avg_cash_deal_inr: 125_000, collection_pct: 92,
  },
};

export const BET_STATUSES = ["planned", "testing", "scaling", "paused", "stopped"] as const;

export interface BetDef {
  bet_id: string; name: string; concept: string; why: string;
  base_inr: number; stretch_inr: number; contribution_note: string;
  confidence: number; confidence_basis: string; team_weeks: number;
  budget: string; timeline: string; test: string; kpis: string;
  critical_variable: string; early_signal: string; scale_if: string; change_if: string; stop_if: string;
  campaigns: string[]; lane: Lane | null;
}

/** Slide 2 + Slide 3. Contributions are cash collected (base economics ₹72,250 per signed deal; stretch ₹1,03,500). */
export const BETS: BetDef[] = [
  {
    bet_id: "B1", name: "Tiered packages + pay-early terms", lane: null, campaigns: [],
    concept: "₹8L title / ₹3L associate / ₹1L partner tiers, 50% due on signing, 5% early-pay discount.",
    why: "Bigger deals and cash that arrives sooner. Multiplies every other bet, so it ships first.",
    base_inr: 890_000, stretch_inr: 1_640_000, contribution_note: "+₹8.9L on base volume; ₹16.4L of the stretch",
    confidence: 0.5, confidence_basis: "No direct evidence in last year's data (no tiered offer was tested).", team_weeks: 2,
    budget: "₹15k + 5% early-pay discount", timeline: "Weeks 0-2",
    test: "A/B the first 20 proposals: tiered vs flat.", kpis: "Average cash deal ≥ ₹1.2L; ≥ 90% collected on time",
    critical_variable: "Will brands buy up? Risk: slower closes.", early_signal: "Tier mix and win rate of the first 20 proposals",
    scale_if: "Average deal ≥ ₹1.2L and win rate within 10 pts of flat → tier every deal",
    change_if: "Win rate down > 10 pts → add a ₹75k mid tier", stop_if: "Early-pay used by < 20% → drop the discount",
  },
  {
    bet_id: "B2", name: "Inbound sponsor engine", lane: "inbound", campaigns: ["SC04"],
    concept: "Sponsor page with audience proof and category exclusivity, promoted to Mumbai brand teams.",
    why: "Inbound signed 7 of 7 proposals last year: intent is already there.",
    base_inr: 620_000, stretch_inr: 1_590_000, contribution_note: "Inbound lane of the target model",
    confidence: 0.7, confidence_basis: "Inbound (SC04) signed every proposal it sent last year.", team_weeks: 5,
    budget: "₹30k promotion", timeline: "Weeks 1-9",
    test: "Track weekly form fills from week 1.", kpis: "≥ 4 form fills a week; fill → meeting ≥ 65%; cost per meeting ≤ ₹1.5k",
    critical_variable: "Lead intent. Risk: no-budget form fills.", early_signal: "Form fills per week; fill → meeting rate",
    scale_if: "≥ 4 fills a week and ≥ 65% meet → double promotion",
    change_if: "< 2 fills a week after 3 weeks → change the offer", stop_if: "≥ 8 opportunities and 0 signed (campaign rule)",
  },
  {
    bet_id: "B3", name: "Partner referral engine", lane: "warm", campaigns: ["SC02"],
    concept: "Ask each of last year's 24 partners for 2 intros to peer brands; thank-you mixer.",
    why: "Warm intros signed 8 of 9 opportunities last year.",
    base_inr: 810_000, stretch_inr: 2_040_000, contribution_note: "≈58% of the warm lane",
    confidence: 0.8, confidence_basis: "Partner intros (SC02) converted 8 of 9 opportunities.", team_weeks: 8,
    budget: "₹25k thank-you mixer", timeline: "Weeks 1-8",
    test: "Pilot with 10 partners in week 1.", kpis: "≥ 1 intro per ask; intro → meeting ≥ 70%",
    critical_variable: "Intros per ask. Risk: partner fatigue.", early_signal: "Intros per ask in the 10-partner pilot",
    scale_if: "≥ 3 signed and ≥ 50% opp → signed → ask all 24 + alumni",
    change_if: "< 0.5 intros per ask → add give-back perks", stop_if: "0 intros from 10 asks → owner moves to inbound",
  },
  {
    bet_id: "B4", name: "Creator and ambassador referrals", lane: "warm", campaigns: ["SC05"],
    concept: "Creators refer brands they already work with; referral fee paid only on collected cash.",
    why: "Creator referrals signed 9 of 9 opportunities last year.",
    base_inr: 580_000, stretch_inr: 1_630_000, contribution_note: "≈42% of the warm lane",
    confidence: 0.7, confidence_basis: "Creator referrals (SC05) converted 9 of 9 opportunities, on a small base.", team_weeks: 8,
    budget: "₹40k + 5% fee on collected cash", timeline: "Weeks 1-10",
    test: "Recruit 10 creators in weeks 1-2.", kpis: "≥ 1.5 referrals per creator; fees ≤ 7% of cash",
    critical_variable: "Referral fit. Risk: fees eat cash.", early_signal: "Referrals per creator; meeting rate",
    scale_if: "≥ 3 signed and ≥ 50% opp → signed → recruit 10 more",
    change_if: "< 20% opp → signed after 3 opps → tighter brief", stop_if: "Fees > 10% of cash, or ≥ 8 opps and 0 signed",
  },
  {
    bet_id: "B5", name: "Targeted outbound test (capped)", lane: "outbound", campaigns: ["SC01", "SC03", "SC06"],
    concept: "60 Mumbai brands in the 3 converting categories, with a new pitch. Capped, 2-week test.",
    why: "Cold won 0 of 21 proposals last year, so it only gets a small, capped test.",
    base_inr: 60_000, stretch_inr: 190_000, contribution_note: "Outbound lane of the target model",
    confidence: 0.2, confidence_basis: "Last year's cold channels (SC01, SC03, SC06) signed 0 deals.", team_weeks: 4,
    budget: "₹10k", timeline: "Weeks 2-5",
    test: "2-week test on 60 brands.", kpis: "Reply ≥ 15%, meeting ≥ 10%, a signed deal by week 5",
    critical_variable: "Reply rate. Risk: wasted team time.", early_signal: "Reply rate after the first 30 brands",
    scale_if: "≥ 3 signed → widen to 150 brands",
    change_if: "Reply < 10% after 30 reached → one new pitch", stop_if: "≥ 8 opps and 0 signed, or no proposal by week 5",
  },
];

export const REJECTED = [
  "Mass cold email (91 brands reached, 0 signed)",
  "LinkedIn InMail at volume (37 brands, 0 signed)",
  "Reviving dead conversations (10 deals, 0 signed)",
  "Barter / media-swap deals (no cash; media brands lost 6 of 10)",
];

export interface BetState { bet_id: string; confidence: number; team_weeks: number; status: string; owner_id: string | null; note: string | null; updated_at: string | null; updated_by: string | null }
export interface PlanData { inputs: Record<Scenario, PlanInputs>; inputMeta: Record<Scenario, Record<string, { updated_at: string | null; updated_by: string | null }>>; bets: BetState[] }

// ---------- storage ----------
export async function seedPlanIfEmpty(db: Db) {
  const params: unknown[] = [];
  const rows: string[] = [];
  for (const sc of SCENARIOS)
    for (const [k, v] of Object.entries(DEFAULT_INPUTS[sc])) {
      params.push(sc, k, v);
      rows.push(`($${params.length - 2},$${params.length - 1},$${params.length})`);
    }
  await db.query(`INSERT INTO plan_inputs (scenario, key, value) VALUES ${rows.join(",")} ON CONFLICT (scenario, key) DO NOTHING`, params);
  const bp: unknown[] = [];
  const br = BETS.map((b) => {
    bp.push(b.bet_id, b.confidence, b.team_weeks);
    return `($${bp.length - 2},$${bp.length - 1},$${bp.length},'planned')`;
  });
  await db.query(`INSERT INTO plan_bets (bet_id, confidence, team_weeks, status) VALUES ${br.join(",")} ON CONFLICT (bet_id) DO NOTHING`, bp);
}

export async function loadPlan(db: Db): Promise<PlanData> {
  const [inRows, betRows] = await Promise.all([
    db.query<{ scenario: Scenario; key: string; value: number; updated_at: string | null; updated_by: string | null }>("SELECT * FROM plan_inputs"),
    db.query<BetState>("SELECT * FROM plan_bets ORDER BY bet_id"),
  ]);
  const inputs = { base: { ...DEFAULT_INPUTS.base }, stretch: { ...DEFAULT_INPUTS.stretch } };
  const inputMeta: PlanData["inputMeta"] = { base: {}, stretch: {} };
  for (const r of inRows) {
    if (!(r.scenario in inputs) || !(r.key in PLAN_KEYS)) continue;
    inputs[r.scenario][r.key] = Number(r.value);
    inputMeta[r.scenario][r.key] = { updated_at: r.updated_at, updated_by: r.updated_by };
  }
  const bets = BETS.map((b) => {
    const r = betRows.find((x) => x.bet_id === b.bet_id);
    return r
      ? { ...r, confidence: Number(r.confidence), team_weeks: Number(r.team_weeks) }
      : { bet_id: b.bet_id, confidence: b.confidence, team_weeks: b.team_weeks, status: "planned", owner_id: null, note: null, updated_at: null, updated_by: null };
  });
  return { inputs, inputMeta, bets };
}

// ---------- the target model ----------
const r1 = (n: number) => Math.round(n * 10) / 10;

export function runModel(inp: PlanInputs) {
  const lanes = LANES.map((l) => {
    const prospects = inp[`${l}.prospects`];
    const meetings = prospects * (inp[`${l}.meet_pct`] / 100);
    const proposals = meetings * (inp[`${l}.proposal_pct`] / 100);
    const signed = proposals * (inp[`${l}.win_pct`] / 100);
    return { lane: l, label: LANE_INFO[l].label, prospects, meetings: r1(meetings), proposals: r1(proposals), signed: r1(signed), _signed: signed, _meetings: meetings, _proposals: proposals };
  });
  const signed = lanes.reduce((s, x) => s + x._signed, 0);
  const cashPerDeal = (inp.cash_share_pct / 100) * inp.avg_cash_deal_inr * (inp.collection_pct / 100);
  const contracted = signed * (inp.cash_share_pct / 100) * inp.avg_cash_deal_inr;
  const collected = contracted * (inp.collection_pct / 100);
  return {
    lanes: lanes.map((x) => ({
      lane: x.lane, label: x.label, prospects: x.prospects, meetings: x.meetings, proposals: x.proposals, signed: x.signed,
      cash_collected_inr: Math.round(x._signed * cashPerDeal), share_of_cash_pct: collected ? r1((x._signed * cashPerDeal * 100) / collected) : 0,
    })),
    totals: {
      prospects: lanes.reduce((s, x) => s + x.prospects, 0),
      meetings: r1(lanes.reduce((s, x) => s + x._meetings, 0)),
      proposals: r1(lanes.reduce((s, x) => s + x._proposals, 0)),
      signed: r1(signed),
      cash_deals: r1(signed * (inp.cash_share_pct / 100)),
      cash_contracted_inr: Math.round(contracted),
      cash_collected_inr: Math.round(collected),
      cash_collected_per_signed_deal_inr: Math.round(cashPerDeal),
      proposals_per_owner_4_owners: r1(lanes.reduce((s, x) => s + x._proposals, 0) / 4),
    },
  };
}

// ---------- calibration against last year's actuals ----------
const pctOf = (n: number, d: number) => (d > 0 ? r1((n / d) * 100) : null);

function verdict(assumed: number, actual: number | null, sample: number) {
  if (actual == null || sample < 5) return { flag: "thin_evidence" as const, text: `Only ${sample} in last year's sample: treat as a guess.` };
  const diff = r1(assumed - actual);
  if (diff > 5) return { flag: "above_actual" as const, text: `${diff} pts ABOVE last year's actual: aggressive, needs a reason.` };
  if (diff < -5) return { flag: "below_actual" as const, text: `${Math.abs(diff)} pts below last year's actual: conservative.` };
  return { flag: "in_line" as const, text: "Within 5 pts of last year's actual." };
}

export function calibration(ds: Dataset, asOf: string, inputs: Record<Scenario, PlanInputs>) {
  const c = buildCtx(ds, asOf);
  const camps = campaignTable(c);
  const lanes = LANES.map((l) => {
    const rows = camps.filter((x) => LANE_INFO[l].campaigns.includes(x.campaign_id));
    const reached = rows.reduce((s, x) => s + x.brands_reached, 0);
    const meetings = rows.reduce((s, x) => s + x.meetings_held, 0);
    const proposals = rows.reduce((s, x) => s + x.proposals, 0);
    const signed = rows.reduce((s, x) => s + x.confirmed, 0);
    const actual: Record<RateKey, { value: number | null; n: number; d: number }> = {
      meet_pct: { value: pctOf(meetings, reached), n: meetings, d: reached },
      proposal_pct: { value: pctOf(proposals, meetings), n: proposals, d: meetings },
      win_pct: { value: pctOf(signed, proposals), n: signed, d: proposals },
    };
    return {
      lane: l, label: LANE_INFO[l].label, campaigns: LANE_INFO[l].campaigns, source_note: LANE_INFO[l].note,
      last_year: { brands_reached: reached, meetings, proposals, signed, confirmed_value_inr: rows.reduce((s, x) => s + x.confirmed_value_inr, 0) },
      rates: RATE_KEYS.map((k) => ({
        key: `${l}.${k}`, label: RATE_LABEL[k],
        actual_pct: actual[k].value, actual_fraction: `${actual[k].n}/${actual[k].d}`,
        base_pct: inputs.base[`${l}.${k}`], stretch_pct: inputs.stretch[`${l}.${k}`],
        base_check: verdict(inputs.base[`${l}.${k}`], actual[k].value, actual[k].d),
        stretch_check: verdict(inputs.stretch[`${l}.${k}`], actual[k].value, actual[k].d),
      })),
    };
  });
  const confirmed = c.opps.filter((o) => o.stage === "partner_confirmed");
  const cashConf = confirmed.filter((o) => o.opp.support_type === "cash");
  const cashValue = cashConf.reduce((s, o) => s + o.confirmed, 0);
  const fn = funnel(c);
  const avgCash = cashConf.length ? Math.round(cashValue / cashConf.length) : null;
  return {
    as_of: asOf,
    lanes,
    deal_economics: {
      confirmed_deals: confirmed.length,
      cash_deals: cashConf.length,
      in_kind_deals: confirmed.length - cashConf.length,
      cash_share_pct: { actual: pctOf(cashConf.length, confirmed.length), base: inputs.base.cash_share_pct, stretch: inputs.stretch.cash_share_pct, base_check: verdict(inputs.base.cash_share_pct, pctOf(cashConf.length, confirmed.length), confirmed.length) },
      avg_cash_deal_inr: { actual: avgCash, base: inputs.base.avg_cash_deal_inr, stretch: inputs.stretch.avg_cash_deal_inr, note: avgCash ? `Base is ${r1((inputs.base.avg_cash_deal_inr / avgCash) * 100)}% and stretch ${r1((inputs.stretch.avg_cash_deal_inr / avgCash) * 100)}% of last year's average cash deal.` : "No confirmed cash deals yet." },
      cash_confirmed_value_inr: cashValue,
      collection: {
        cash_logged_inr: fn.cash_collected_inr,
        actual_pct: cashValue ? pctOf(fn.cash_collected_inr, cashValue) : null,
        base: inputs.base.collection_pct, stretch: inputs.stretch.collection_pct,
        note: fn.cash_collected_inr ? null : "No cash receipts are logged and the source has no payment data, so the collection rate is an ASSUMPTION with no evidence behind it. Log receipts on Pipeline & Cash to start measuring it.",
      },
    },
  };
}

// ---------- bets: live score, ranking and evidence ----------
export function betTable(ds: Dataset, asOf: string, plan: PlanData, avgCashActual: number | null) {
  const camps = campaignTable(buildCtx(ds, asOf));
  const rows = BETS.map((b) => {
    const st = plan.bets.find((x) => x.bet_id === b.bet_id)!;
    const score = st.team_weeks > 0 ? r1((b.stretch_inr / 100_000) * st.confidence / st.team_weeks) : 0;
    const linked = camps.filter((x) => b.campaigns.includes(x.campaign_id)).map((x) => ({
      campaign_id: x.campaign_id, campaign_name: x.campaign_name, status: x.status, status_reason: x.status_reason,
      opportunities: x.opportunities, confirmed: x.confirmed, opp_to_confirmed_pct: x.opp_to_confirmed_pct, reply_rate_pct: x.reply_rate_pct, confirmed_value_inr: x.confirmed_value_inr,
    }));
    const live = b.bet_id === "B1"
      ? { metric: "Average cash deal (last year)", value_inr: avgCashActual, kpi_threshold_inr: 120_000, meets_kpi: avgCashActual != null && avgCashActual >= 120_000, note: "Tiering is untested: last year's average is the baseline the A/B test must beat." }
      : null;
    return {
      ...b, ...st, owner_id: st.owner_id, owner_name: st.owner_id ? ds.owners.find((o) => o.owner_id === st.owner_id)?.owner_name ?? st.owner_id : null,
      default_confidence: b.confidence, default_team_weeks: b.team_weeks,
      score, score_formula: `${r1(b.stretch_inr / 100_000)} × ${st.confidence} ÷ ${st.team_weeks}`,
      evidence: linked, live_kpi: live,
    };
  });
  rows.sort((a, z) => z.score - a.score);
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

export function computePlan(ds: Dataset, asOf: string, plan: PlanData) {
  const base = runModel(plan.inputs.base);
  const stretch = runModel(plan.inputs.stretch);
  const cal = calibration(ds, asOf, plan.inputs);
  const bets = betTable(ds, asOf, plan, cal.deal_economics.avg_cash_deal_inr.actual);
  const laneBets = bets.filter((b) => b.lane);
  const active = bets.filter((b) => b.status !== "stopped" && b.status !== "paused");
  const sum = (xs: typeof bets, k: "base_inr" | "stretch_inr") => xs.reduce((s, b) => s + b[k], 0);
  return {
    as_of: asOf,
    goal: "Sponsorship CASH COLLECTED before the fest (not confirmed value).",
    formula: "prospects × meeting rate × proposal rate × win rate = signed; × cash share × average cash deal = contracted; × collection rate = collected",
    scenarios: { base: { inputs: plan.inputs.base, ...base }, stretch: { inputs: plan.inputs.stretch, ...stretch } },
    last_year: {
      cash_confirmed_value_inr: cal.deal_economics.cash_confirmed_value_inr,
      cash_logged_inr: cal.deal_economics.collection.cash_logged_inr,
      note: "Last year = the provided dataset as of the selected date. Base and stretch inputs are ASSUMPTIONS.",
    },
    calibration: cal,
    bets,
    bet_checks: {
      lane_bets_base_inr: sum(laneBets, "base_inr"), model_base_inr: base.totals.cash_collected_inr,
      lane_bets_stretch_inr: sum(laneBets, "stretch_inr"), model_stretch_inr: stretch.totals.cash_collected_inr,
      note: "Bets B2-B5 split the lanes of the model, so they should add up to the model total. B1 is a multiplier (bigger deals), already inside the stretch average deal, so it is not added again.",
      active_bets: active.map((b) => b.bet_id),
      paused_or_stopped: bets.filter((b) => !active.includes(b)).map((b) => ({ bet_id: b.bet_id, status: b.status, base_inr_at_risk: b.base_inr, stretch_inr_at_risk: b.stretch_inr })),
    },
    rejected: REJECTED,
    prioritisation: "Score = stretch ₹L × confidence ÷ team-weeks (value per unit of team time, discounted by how sure we are). Overlap: a brand counts once, under its first source.",
  };
}
export type PlanView = ReturnType<typeof computePlan>;

/** Applies overrides to a scenario without saving (for what-ifs). Unknown keys or out-of-range values are rejected. */
export function applyOverrides(base: PlanInputs, changes: { key: string; value: number }[]) {
  const next = { ...base };
  const errors: string[] = [];
  for (const ch of changes) {
    const meta = PLAN_KEYS[ch.key];
    const v = Number(ch.value);
    if (!meta) { errors.push(`Unknown input "${ch.key}". Valid: ${Object.keys(PLAN_KEYS).join(", ")}`); continue; }
    if (!Number.isFinite(v) || v < meta.min || v > meta.max) { errors.push(`${ch.key} must be between ${meta.min} and ${meta.max}`); continue; }
    next[ch.key] = v;
  }
  return { next, errors };
}
