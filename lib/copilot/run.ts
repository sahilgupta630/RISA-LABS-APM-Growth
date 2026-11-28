import { GoogleGenAI, type Content, type Part } from "@google/genai";
import type { Db } from "../db";
import { toolsFor, makeToolCtx, runTool, type Proposal } from "./tools";
import type { Me } from "../auth/users";
import { istDate } from "../metrics";
import { RULE_TEXT } from "../rules";

// Auto-updating alias: pinned versions (e.g. gemini-2.5-flash) get retired for new API keys.
// Lite first: on free-tier keys the full flash model often has little or no quota (429) and can stall for
// 25 s+ before failing (504), while lite answers in under a second with the same tools and grounding.
export const DEFAULT_MODEL = "gemini-flash-lite-latest";
const MAX_STEPS = 10;
const MAX_HISTORY = 40;
/** The other model, tried when the first is rate-limited, timing out, missing or stays overloaded. */
const ALT_MODEL = (m: string) => (m === "gemini-flash-latest" ? "gemini-flash-lite-latest" : "gemini-flash-latest");

/**
 * Per-instance cooldown: a model that hit its quota (429), timed out (504) or doesn't exist (404) is skipped
 * for 10 minutes, so every following question doesn't wait on it again.
 */
const COOLDOWN_MS = 10 * 60_000;
const cooldown = new Map<string, number>();
const usable = (m: string) => (cooldown.get(m) ?? 0) <= Date.now();

const errText = (e: unknown) => String((e as Error)?.message ?? e);
const isRateLimited = (e: unknown) => /"code":\s*429|RESOURCE_EXHAUSTED/i.test(errText(e));
const isOverloaded = (e: unknown) => /"code":\s*50[03]|UNAVAILABLE|high demand|overloaded|timed? ?out|abort/i.test(errText(e));
const isModelMissing = (e: unknown) => /"code":\s*404|NOT_FOUND|no longer available|is not supported/i.test(errText(e));
/** Deadline/timeout: retrying the same slow model would blow the request budget, so fall back at once. */
const isDeadline = (e: unknown) => /"code":\s*504|DEADLINE_EXCEEDED|timed? ?out|abort/i.test(errText(e));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
type GenReq = Parameters<GoogleGenAI["models"]["generateContent"]>[0];

/**
 * Tries the requested model, then the other one, skipping any model in cooldown.
 * Overload (503): retry with backoff. Rate limit (429), timeout (504) or missing model (404): put that model
 * in cooldown and move on at once, since waiting would exceed the request budget. Returns the model that answered.
 */
async function generateWithRetry(ai: GoogleGenAI, req: GenReq) {
  const first = String(req.model);
  let order = [first, ALT_MODEL(first)].filter(usable);
  if (!order.length) order = [first]; // both cooling down: still try rather than fail without asking
  let lastErr: unknown;
  for (const model of order) {
    for (const wait of [0, 1500, 4000]) {
      if (wait) await sleep(wait);
      try { return { res: await ai.models.generateContent({ ...req, model }), model }; }
      catch (e) {
        lastErr = e;
        if (!(isOverloaded(e) || isRateLimited(e) || isModelMissing(e) || isDeadline(e))) throw e;
        if (isRateLimited(e) || isModelMissing(e) || isDeadline(e)) { cooldown.set(model, Date.now() + COOLDOWN_MS); break; }
      }
    }
  }
  throw lastErr;
}

export interface ToolTrace { name: string; args: Record<string, unknown>; ok: boolean; preview: string }
export interface CopilotResult { reply: string; history: Content[]; tools: ToolTrace[]; proposals: Proposal[]; model: string; suggestions: string[] }

// ---------- suggested follow-ups ----------
/** The model ends each answer with one line "NEXT: q1 | q2 | q3"; we strip it from the reply and return the questions. */
const NEXT_RE = /^\s*[*_]*\s*next\s*[*_]*\s*:\s*(.+)$/im;
export function extractSuggestions(reply: string): { reply: string; suggestions: string[] } {
  const lines = reply.split("\n");
  let found: string[] = [];
  for (let i = lines.length - 1; i >= Math.max(0, lines.length - 4); i--) {
    const m = NEXT_RE.exec(lines[i]);
    if (!m) continue;
    found = m[1].split("|")
      .map((s) => s.replace(/^[\s\d.)\-•*"“”'`]+|[\s"“”'`*]+$/g, "").trim())
      .filter((s) => s.length >= 4 && s.length <= 90);
    lines.splice(i, 1);
    break;
  }
  return { reply: lines.join("\n").trimEnd(), suggestions: found };
}

/** Fallback when the model gives none: follow-ups keyed to the tools the answer used (most specific first). */
const RULES: { tool: string; qs: string[]; admin?: boolean }[] = [
  { tool: "simulate_plan", qs: ["Save this change to the plan", "What do we need to hit ₹30L?"], admin: true },
  { tool: "simulate_plan", qs: ["What if the warm win rate is 55%?"] },
  { tool: "get_growth_plan", qs: ["What if our warm win rate is only 50%?", "Which bet should we pause, and why?"] },
  { tool: "compare_campaigns", qs: ["Create tasks for the top 2 actions", "Why did the cold channels fail?"] },
  { tool: "get_pipeline", qs: ["Which deals are stalled 14+ days?", "Create a follow-up task for the oldest deal"] },
  { tool: "list_cash_and_decisions", qs: ["Which confirmed partners still owe cash?", "Log a cash receipt for a confirmed deal"] },
  { tool: "get_funnel", qs: ["Which campaign leaks most at that stage?"] },
  { tool: "get_breakdown", qs: ["Who on the team has the most overdue work?"] },
  { tool: "get_overview", qs: ["Which campaigns should we scale, change or stop?", "Where is the biggest bottleneck in the funnel?"] },
  { tool: "list_tasks", qs: ["Which tasks are overdue, and who owns them?"] },
];
const GENERIC = ["Are we on track for the partnership target?", "Is our ₹20.6L base target realistic?", "Where is the biggest bottleneck in the funnel?"];

export function ruleSuggestions(tools: ToolTrace[], me: Me, asked: string): string[] {
  const used = new Set(tools.map((t) => t.name));
  const out: string[] = [];
  for (const r of RULES) if (used.has(r.tool) && (!r.admin || me.role === "admin")) out.push(...r.qs);
  if (tools.some((t) => t.name.startsWith("propose_"))) out.push("What else should we do this week?");
  out.push(...GENERIC);
  const seen = new Set<string>([asked.trim().toLowerCase()]);
  return out.filter((q) => { const k = q.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}

/** Model suggestions first, topped up from the rules, max 3, no repeats of the question just asked. */
function mergeSuggestions(fromModel: string[], tools: ToolTrace[], me: Me, asked: string) {
  const seen = new Set<string>([asked.trim().toLowerCase()]);
  const out: string[] = [];
  for (const q of [...fromModel, ...ruleSuggestions(tools, me, asked)]) {
    const k = q.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
    if (out.length === 3) break;
  }
  return out;
}

function userSection(me: Me, ds: Awaited<ReturnType<typeof makeToolCtx>>["ds"]) {
  if (me.role === "admin") return `SIGNED-IN USER
- ${me.display_name} (username ${me.username}), role ADMIN (growth lead). Can change anything: any deal, task, cash receipt, budgets, the decision log and the growth plan.`;
  const o = ds.owners.find((x) => x.owner_id === me.owner_id);
  return `SIGNED-IN USER
- ${me.display_name} (username ${me.username}), role TEAM MEMBER, linked to owner ${me.owner_id}${o ? ` = ${o.owner_name}` : ""}.
- "My/I/mine" means owner ${me.owner_id}: filter tools by owner ${me.owner_id} for questions about their deals, brands, tasks or performance.
- They can read all team data, but can only change THEIR OWN deals (stage, cash) and tasks, and can only assign tasks to themselves.
  They cannot record campaign decisions, edit budgets or change the growth plan (admin only). If they ask for something outside their permissions,
  say so and offer an allowed alternative (e.g. a task for themselves to raise it with the admin).`;
}

function systemPrompt(me: Me, asOf: string, ds: Awaited<ReturnType<typeof makeToolCtx>>["ds"]) {
  return `You are the Growth Analyst & Copilot inside the "Sponsor Growth Center" for a college festival's sponsorship team (Challenge B: maximise sponsorship cash collected). The team works from Mumbai.

DATA CONTEXT
- Source dataset: ${ds.event.event_name} (fictional/synthetic), event ${istDate(ds.event.event_starts_at)} to ${istDate(ds.event.event_ends_at)}, records ${istDate(ds.event.history_start)} to ${istDate(ds.event.history_end)}, currency INR.
- The user has selected the snapshot date ${asOf} (end of day, Asia/Kolkata). Use it unless the user asks about another date.
- Owners: ${ds.owners.map((o) => `${o.owner_id}=${o.owner_name}`).join(", ")}.
- Sponsor campaigns: ${ds.campaigns.map((c) => `${c.sponsor_campaign_id}=${c.campaign_name} (${c.channel})`).join("; ")}.
- TWO TIME FRAMES, never mix them up: (a) LAST YEAR's actuals = the dataset above (campaigns SC01-SC06, deals, tasks); (b) the GROWTH PLAN for the next festival = target model (base/stretch cash collected) + five ranked bets B1-B5, from get_growth_plan. The plan's numbers are ASSUMPTIONS calibrated against (a). For "what's our target / is it realistic / which bet / what if X" use get_growth_plan and simulate_plan.
- Data changes while you work (users edit stages, tasks, cash). Always call tools for current numbers; never reuse numbers from memory or earlier turns if the question needs fresh data.

${userSection(me, ds)}

HARD RULES
1. Every number you state must come from a tool result in this conversation. Use the calculate tool for any arithmetic beyond reading a value. Never invent or estimate numbers silently.
2. Separate EVIDENCE (tool data) from ASSUMPTIONS (e.g. the projection's stage win probabilities, SIMULATED budgets/spend) and say which is which.
3. Business rules: a reply is not qualification; qualification is not a confirmed partnership; "confirmed value" is a reported amount and is NOT cash collected. Cash collected only comes from receipts logged in the app. Activations show association, not causal attendee uplift. Campaign attribution is observational.
4. If the data cannot answer (e.g. loss reasons, bank receipts, causal impact, sponsor satisfaction, anything not in the tables), say so plainly, say what data would be needed, and then GIVE the closest answer the data does support by calling a tool (e.g. no loss reasons -> show which lost/withdrawn deals, their campaign, last stage and days in stage; no bank receipts -> show confirmed value and what is logged). Do not guess.
5. If a question is ambiguous (which date, which campaign), state the assumption you made in one short line, or ask if the answer would differ materially.
6. Actions: to create/update tasks, move deal stages, log cash, record decisions, or change the growth plan (inputs or a bet's status/confidence/owner), call the matching propose_* tool. Proposals are shown to the user with Confirm buttons; they are NOT saved until the user confirms. Never claim an action was done. When you recommend actions, offer to create them as tasks (with owner and due date).
7. Recommendations must cite the specific metric and threshold behind them. The campaign decision rules are EXACTLY these; quote their numbers verbatim and never round or paraphrase a threshold:
${RULE_TEXT.map((r) => `   - ${r}`).join("\n")}
8. Stay on this product's data. For general marketing questions, answer briefly and tie back to what the data shows.

STYLE
- Lead with the direct answer in 1-2 sentences, then short bullets with the supporting numbers.
- Plain text and simple markdown only (bold, bullets). Never LaTeX or math markup such as $\ge$: write the symbols ≥ ≤ × ÷ directly.
- Format money in Indian style (₹22.4 L = 22,40,000; 1 L = 100,000). Show percentages with one decimal.
- End data answers with a compact line "Data: <tools used>, as of <date>" so users can verify.
- Then, as the VERY LAST line, write exactly: NEXT: <question 1> | <question 2> | <question 3>
  These are 2-3 short follow-ups (max 9 words each) the user is likely to ask next, phrased as the user would type them,
  that your tools can answer from THIS app's data. Build on the numbers you just gave (name the campaign, deal, bet or metric).
  When an action fits, make one of them an action the user can confirm (e.g. "Create a task to follow up with Aster Active",
  "Save this to the plan"${me.role === "admin" ? "" : "; this user is a team member, so only actions on their own deals and tasks"}).
  Never repeat the question just asked. The app shows them as buttons and removes this line from your answer.
- Keep it under ~200 words (not counting the NEXT line) unless the user asks for depth.`;
}

/** Keep the most recent turns, starting at a user text message so function call/response pairs stay intact. */
function trimHistory(h: Content[]) {
  if (h.length <= MAX_HISTORY) return h;
  let i = h.length - MAX_HISTORY;
  while (i < h.length && !(h[i].role === "user" && h[i].parts?.some((p) => typeof p.text === "string"))) i++;
  return h.slice(i);
}

export async function runCopilot(db: Db, me: Me, opts: { message: string; history: Content[]; asOf: string }): Promise<CopilotResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error("GEMINI_API_KEY is not set. Add it to .env.local (local) or the Vercel project settings."), { status: 503 });
  let model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const ai = new GoogleGenAI({ apiKey: key, apiVersion: "v1beta", httpOptions: { timeout: 25_000 } }); // *-latest aliases and function calling live on v1beta
  const ctx = await makeToolCtx(db, me, opts.asOf);
  const tools = toolsFor(me);
  const contents: Content[] = [...trimHistory(opts.history ?? []), { role: "user", parts: [{ text: opts.message }] }];
  const traces: ToolTrace[] = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const gen = await generateWithRetry(ai, {
      model,
      contents,
      config: {
        systemInstruction: systemPrompt(me, opts.asOf, ctx.ds),
        tools: [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parametersJsonSchema: t.parameters })) }],
        temperature: 0.2,
      },
    });
    const res = gen.res;
    model = gen.model; // stay on the fallback for the rest of this answer once the main model is limited
    const modelContent = res.candidates?.[0]?.content;
    const calls = res.functionCalls ?? [];
    if (modelContent) contents.push({ role: "model", parts: modelContent.parts ?? [] });
    if (!calls.length) {
      const raw = (res.text ?? "").trim() || "I couldn't produce an answer for that. Could you rephrase?";
      const { reply, suggestions } = extractSuggestions(raw);
      return { reply, history: contents, tools: traces, proposals: ctx.proposals, model, suggestions: mergeSuggestions(suggestions, traces, me, opts.message) };
    }
    const responses: Part[] = [];
    for (const call of calls) {
      const name = call.name ?? "";
      const args = (call.args ?? {}) as Record<string, unknown>;
      const out = await runTool(name, args, ctx);
      const ok = !(out && typeof out === "object" && "error" in (out as object));
      const text = JSON.stringify(out);
      traces.push({ name, args, ok, preview: text.length > 400 ? text.slice(0, 400) + "…" : text });
      responses.push({ functionResponse: { id: call.id, name, response: { result: out } } });
    }
    contents.push({ role: "user", parts: responses });
  }
  return {
    reply: "I stopped after too many analysis steps without reaching an answer. Try a narrower question.",
    history: contents, tools: traces, proposals: ctx.proposals, model,
    suggestions: mergeSuggestions([], traces, me, opts.message),
  };
}
