# Sponsor Growth Center

**RISA Labs · Growth APM assignment · Challenge B: Sponsorship Growth · Mumbai**
Sahil Kumar Gupta · 23ME10106 · IIT Kharagpur

**Goal: maximise sponsorship cash *collected* before the festival**, not just confirmed. In last year's data, ₹20.0L of cash deals were confirmed and ₹0 was logged as received, and that gap shaped every choice below.

| Deliverable | Where |
|---|---|
| Strategy slides (cover + 3 content slides) | PDF in the submission; source deck in Claude |
| Working product | **Live: https://risa-labs-apm-growth-eight.vercel.app** · log in as `admin` / `admin123` (team member: `meera` / `team123`) |
| Source code | https://github.com/sahilgupta630/RISA-LABS-APM-Growth |
| This README | Research, assumptions, calculations, data sources, prioritisation, setup, tools, testing, limitations |

**A 2-minute tour of the product**
1. **Command Center:** the first line says where we stand in plain words: 4 partnerships short of 28; ₹22.4L confirmed, ₹0 collected; 3 channels say scale, 3 say stop.
2. **Growth Plan:** slides 1–2 as live data. Edit a win rate and the cash target updates before you save. Every assumption is flagged against last year's actual rate.
3. **Copilot (right panel):** ask "What if our warm win rate is only 50%?" → base falls from ₹20.6L to ₹17.4L. Then click an **Ask next** chip, or ask it to pause a bet; nothing changes until you press **Confirm**.
4. **Campaigns:** set "Data as of" to 10 Mar to see the scale/change/stop rules fire mid-campaign.
5. **Pipeline & Cash:** 26 deals stalled 14+ days; log a cash receipt and every view, including the Copilot, updates.

---

## Contents
1. [Strategy: research, target model and calculations](#1-strategy-research-target-model-and-calculations)
2. [Data sources: sourced facts vs assumptions](#2-data-sources-sourced-facts-vs-assumptions)
3. [Prioritisation framework and the five bets](#3-prioritisation-framework-and-the-five-bets)
4. [Experimentation: signals and scale / change / stop rules](#4-experimentation-signals-and-scale--change--stop-rules)
5. [The product](#5-the-product)
6. [AI Copilot](#6-ai-copilot)
7. [How the metrics are calculated](#7-how-the-metrics-are-calculated)
8. [Architecture](#8-architecture)
9. [Setup](#9-setup)
10. [Testing done](#10-testing-done)
11. [Tools used: what was reused, modified and verified](#11-tools-used-what-was-reused-modified-and-verified)
12. [Known limitations and what I'd do next](#12-known-limitations-and-what-id-do-next)

---

## 1. Strategy: research, target model and calculations

### Why Mumbai
India's advertising and brand-marketing hub: the marketing decision-makers of the brands we sell to are a meeting away, and the city's dense college base is the 18–24 audience sponsors pay to reach. *(Qualitative reasoning. No external statistics are used in the model.)*

### What last year's data says (evidence, CampusFest 2025 dataset)

| Channel group | Brands reached | Meetings | Proposals | Signed | Cash deals / value |
|---|---|---|---|---|---|
| Warm referrals (SC02 partner intros, SC05 creators) | 27 | 23 (85%) | 18 (78%) | 17 (94% of proposals) | 14 / ₹13.65L |
| Inbound form (SC04) | 17 | 13 (76%) | 7 (54%) | 7 (100%) | 6 / ₹6.35L |
| Cold (SC01 email, SC03 LinkedIn, SC06 revival) | 141 | 24 (17%) | 21 (88%) | 0 (0%) | 0 |

- **Funnel:** 180 brands reached → 60 meetings → 46 proposals → 24 signed. ₹22.4L confirmed, of which ₹2.4L is in-kind (4 deals). **Cash-type confirmed value: ₹20.0L. Cash logged as received: ₹0.**
- **Deal size:** average ₹93k, median ₹95k, range ₹35k–₹2L. Cash deals average ₹1.0L.
- **Speed:** median 10 days from opportunity to signature, 5 days from proposal. 7 signings in February, 16 in March, 1 in April (fest on 12 April).
- **Sponsor fit:** food & beverage, mobility and consumer products account for 16 of 24 signings. Media brands lost 6 of 10 deals.

**What this tells us:** warm and inbound sources convert almost every proposal, while cold outreach produces meetings and proposals but no signatures. Closing is fast, so the constraint is *sourcing* the right brands, and *collecting* the cash once they sign.

### Who we sell to
Mumbai brands whose marketing targets 18–24s, in the categories that converted (F&B, mobility, consumer products). They buy sampling, creator content or campus hiring reach, and can pay cash before the fest. Barter and media-swap deals are deprioritised because they add no cash.

### Target model

**Formula, per lane:** prospects × meeting rate × proposal rate × win rate = signed deals; × cash share × average cash deal = cash contracted; × collection rate = **cash collected before the fest.**

Rates are last year's, discounted by 10–35 points. Cold gets a small, capped test rate instead of last year's 0%.

| Lane | Base: prospects / meet / propose / win | Signed | Stretch: prospects / meet / propose / win | Signed |
|---|---|---|---|---|
| Warm referrals | 60 / 70% / 70% / 65% | 19.1 | 90 / 75% / 75% / 70% | 35.4 |
| Inbound | 35 / 65% / 50% / 75% | 8.5 | 50 / 70% / 55% / 80% | 15.4 |
| Targeted outbound | 60 / 15% / 60% / 15% | 0.8 | 80 / 15% / 60% / 25% | 1.8 |
| **Total** | 155 prospects → 73.8 meetings → 46.2 proposals | **28.5** | 220 → 114.5 → 77.1 | **52.6** |

| | Base (commit) | Stretch (aim) |
|---|---|---|
| Cash share of deals (last year 83%) | 85% | 90% |
| Average cash deal (last year ₹1.0L) | ₹1.0L | ₹1.25L (one ₹8L title + four ₹3L associates, the rest at ~₹0.93L) |
| Cash contracted | ₹24.2L | ₹59.2L |
| Collected before the fest (50% due on signing, balance 14 days pre-fest) | 85% | 92% |
| **Cash collected before the fest** | **₹20.6L** (₹20,55,603) | **₹54.5L** (₹54,47,981) |

**Worked example, warm lane (base):** 60 × 0.70 = 42 meetings; × 0.70 = 29.4 proposals; × 0.65 = 19.1 signed. Across all lanes, 28.45 signed × 0.85 × ₹1,00,000 = ₹24,18,250 contracted; × 0.85 = **₹20,55,513**. The app shows ₹20,55,603 because it doesn't round between steps.

**Why believe the number:**
- Every base rate sits *below* last year's actual rate except the outbound win rate (15% vs 0 of 21), which only gets a capped test. The Growth Plan page flags this automatically.
- **Capacity:** base needs 46 proposals in a 12-week window, about 12 per owner across four owners. Last year it was about 19 each.
- **Sensitivity:** the most sensitive input is the warm win rate. At 50% instead of 65%, base falls to ₹17.4L (−₹3.19L), still 87% of last year's cash deals.
- **The stretch is a different shape, not just more volume:** bigger deals from tiered packages, and twice the warm referrals.

---

## 2. Data sources: sourced facts vs assumptions

| Item | Type | Source / basis |
|---|---|---|
| Brands, contacts, campaigns, interactions, qualification history, opportunities, stage history, activations, targets | **Sourced** | `data/Sponsor Dataset.xlsx` (provided by RISA; synthetic CampusFest 2025). Loaded as-is; duplicates removed as its Read-me instructs |
| Funnel rates, deal sizes, speed, category mix (section 1) | **Derived from source** | Computed by `lib/metrics.ts`; cross-checked with an independent pandas calculation |
| Why Mumbai | **Qualitative judgement** | No external statistics used |
| Base and stretch funnel rates, prospects, cash share, average deal, collection rate | **Assumption** | Last year's rates discounted; editable on the Growth Plan page, and every one is flagged against the actual rate |
| Bet confidence and team-weeks | **Assumption** | Confidence anchored to last year's channel results (e.g. inbound 7 of 7 → 0.7); editable |
| Tier prices (₹8L / ₹3L / ₹1L) and the early-pay discount | **Assumption** | Not tested in last year's data; bet B1's A/B test is there to check them |
| Campaign budgets and spend | **Simulated** | The dataset has no spend data. Labelled "Simulated" in the UI; editable |
| Stage win probabilities for the projection (10 / 20 / 40 / 60%) | **Assumption** | Too few closed deals per stage to fit them |
| Cash received | **App data** | Logged in the app; the dataset has none |

Every number in the UI carries a tag: *Source*, *Assumption*, *Simulated* or *App data*.

---

## 3. Prioritisation framework and the five bets

**Score = stretch ₹L × confidence ÷ team-weeks:** value per unit of team time, discounted by how sure we are. Contributions are cash collected: ₹72,250 per signed deal at base economics (0.85 × ₹1.0L × 0.85) and ₹1,03,500 at stretch (0.90 × ₹1.25L × 0.92).

| Rank | Bet | Base → stretch (₹L) | Confidence | Team-weeks | Score | Budget, timeline |
|---|---|---|---|---|---|---|
| 1 | Tiered packages (₹8L / ₹3L / ₹1L), 50% due on signing, 5% early-pay discount | +8.9 on base volume; 16.4 of stretch | 0.5 (no direct evidence) | 2 | 4.1 | ₹15k + discount, weeks 0–2 |
| 2 | Inbound sponsor engine: page with audience proof + category exclusivity | 6.2 → 15.9 | 0.7 (inbound 7 of 7) | 5 | 2.2 | ₹30k, weeks 1–9 |
| 3 | Partner referral engine: 2 intros from each of last year's 24 partners | 8.1 → 20.4 | 0.8 (intros 8 of 9) | 8 | 2.0 | ₹25k, weeks 1–8 |
| 4 | Creator and ambassador referrals, fee paid only on cash | 5.8 → 16.3 | 0.7 (creators 9 of 9) | 8 | 1.4 | ₹40k + 5% fee, weeks 1–10 |
| 5 | Targeted outbound test, capped at 60–80 brands | 0.6 → 1.9 | 0.2 (cold 0 of 21) | 4 | 0.1 | ₹10k, weeks 2–5 |

- **Double down:** B1 ships first because it multiplies every other bet. B2–B4 carry about 97% of base cash.
- **Dependencies and overlap:** B2–B4 split the warm and inbound lanes. A brand counts once, under its first source, so the bets add up to the model total (₹20.7L vs ₹20.6L base, ₹54.5L vs ₹54.5L stretch; the gap is rounding). B1 raises the stretch average deal, so it isn't added again.
- **Budget:** ₹1.2L fixed plus success fees.
- **Rejected:** mass cold email (91 brands, 0 signed), LinkedIn InMail at volume (37 brands, 0 signed), reviving dead conversations (10 deals, 0 signed), barter and media swaps (no cash; media brands lost 6 of 10).

On the **Growth Plan** page the score is recalculated live: change a bet's confidence or effort and the ranking moves. Pausing or stopping a bet shows the ₹ at risk.

---

## 4. Experimentation: signals and scale / change / stop rules

Each bet has one leading indicator read by **week 3**, and preset thresholds, so the decision is made before the data arrives.

| Bet | Early signal | Scale if | Change if | Stop if |
|---|---|---|---|---|
| B1 Tiers | Tier mix and win rate of the first 20 proposals | Avg deal ≥ ₹1.2L, win rate within 10 pts of flat → tier every deal | Win rate down > 10 pts → add a ₹75k tier | Early-pay used by < 20% → drop the discount |
| B2 Inbound | Form fills per week | ≥ 4 a week and ≥ 65% meet → double promotion | < 2 a week by week 3 → new offer | ≥ 8 opportunities and 0 signed |
| B3 Partners | Intros per ask (10-partner pilot) | ≥ 3 signed and ≥ 50% conversion → ask all 24 + alumni | < 0.5 intros per ask → add give-back perks | 0 intros from 10 asks |
| B4 Creators | Referrals per creator | ≥ 3 signed and ≥ 50% conversion → recruit 10 more | < 20% conversion after 3 opportunities → tighter brief | Fees > 10% of cash, or ≥ 8 opportunities and 0 signed |
| B5 Outbound | Reply rate after the first 30 brands | ≥ 3 signed → widen to 150 brands | Reply < 10% → one new pitch | No proposal by week 5 |

**Campaign rules in the product** (`lib/rules.ts`; they drive "Needs attention", campaign status and the Copilot):

| Status | Rule |
|---|---|
| Too early | ≤ 2 opportunities and ≤ 19 brands reached |
| **Scale** | ≥ 3 confirmed AND opportunity → confirmed ≥ 50% |
| **Stop** | ≥ 8 opportunities with 0 confirmed |
| **Change** | ≥ 3 opportunities with opportunity → confirmed < 20%, OR reply rate < 10% after 30+ brands reached |
| Keep | Anything else |

On the original data (as of 20 Apr 2025), Warm Partner Introductions, Creator Network Referrals and Partner Interest Form are rated **scale** (24 of 25 deals confirmed, ₹22.4L). Brand Discovery Email, Brand Leader LinkedIn and Past Conversation Revival are rated **stop** (0 of 33 confirmed).

**Guardrail:** if under 50% of contracted cash is in four weeks before the fest, the whole team switches to collections.

---

## 5. The product

The navigation follows the brief's framework: **Measure → Decide → Diagnose → Execute**.

| Area | What you can do |
|---|---|
| **Command Center** (Measure) | Pick any date: every number is recalculated as of the end of that day (IST), with no later data leaking in. A plain-language status band, KPIs with progress toward goals, a "Needs attention" list generated from the rules, the funnel, targets vs actuals over time, confirmed value by campaign, and pipeline by stage. |
| **Growth Plan** (Decide) | Slides 1–2 as live data. **Target model:** per lane, base and stretch, with last year's actual rate beside every input and a flag (*aggressive* / *conservative* / *thin evidence*); admins edit and preview before saving. **Five bets:** live score and rank, editable confidence, team-weeks, status (planned / testing / scaling / paused / stopped) and owner, the campaign evidence each bet builds on, its thresholds, and a check that the bets add up to the model total. |
| **Campaigns** (Diagnose) | Six campaigns with stage conversion, bottleneck, win rate, simulated budget and spend, cost per confirmed deal, and an automatic scale / keep / change / stop status with the reason. Breakdowns by owner and industry. Budgets are editable and decisions can be logged. |
| **Pipeline & Cash** (Execute) | KPIs including deals stalled 14+ days; a "where the money sits" bar by stage; a kanban of all 58 opportunities with stage colours, idle badges and cash status. Open a deal to see its history and change its stage. The cash log records money actually received. |
| **Tasks & Decisions** (Execute) | KPIs (open, overdue, due in 7 days, done), quick add, a board with priority stripes and overdue chips, a list view, and a decision log with the evidence recorded at the time. |
| **My dashboard** (members) | A member's own deals, cash received vs outstanding, idle deals, win rate, tasks, team rank, and a "Needs your attention" list. |
| **Admin console** | Team performance, user management (add, change role, link to an owner, reset password, deactivate) and an audit trail of every change and who made it. |
| **Data & Rules** | Where each figure comes from, funnel definitions, duplicates removed, known data gaps, and **Reset to original data**. |

### How the slides map to the product
The dataset is last year's festival; the slides plan the next one. The app keeps the two apart on purpose:

| Slide | Lives in the product as |
|---|---|
| 1 · How high can we aim? | **Growth Plan → Target model.** The same math gives ₹20.6L base and ₹54.5L stretch, calibrated live against last year's data. |
| 2 · Where we place our bets | **Growth Plan → Five ranked bets.** The live score, editable inputs, and the campaign evidence behind each bet. |
| 3 · How we'll know what's working | **Campaign rules** rate every channel; each bet carries its thresholds; the Copilot proposes pausing or scaling a bet, applied only on Confirm. |

### Logins and roles

| | Admin (growth lead) | Team member |
|---|---|---|
| Lands on | Command Center | My dashboard |
| Read team data | Everything | Everything (Command Center is shown as a read-only "Team overview") |
| Deals: change stage, log or remove cash | Any deal | Only deals they own |
| Tasks | Create, edit, assign to anyone | Create for themselves; edit only their own |
| Budgets, decision log, growth plan, data reset | Yes | No (the growth plan is read-only) |
| Admin console, other members' dashboards | Yes | No |
| Copilot | All tools | Same read tools; "my" means their owner; no admin-only proposals or suggestions |

**Demo accounts:** `admin` / `admin123`; `riya`, `kabir`, `meera`, `nisha` / `team123` (Riya Kapoor T01, Kabir Shah T02, Meera Iyer T03, Nisha Rao T05). On a public deployment, set `ADMIN_PASSWORD` and `MEMBER_PASSWORD` before the first run.

**Security:** passwords are hashed with scrypt; the session is an HMAC-signed, HTTP-only, 12-hour cookie. Every API call re-reads the user from the database, so role changes and deactivation apply immediately. Permission checks sit inside the write functions (`lib/actions.ts`), so they apply equally to the UI and to Copilot proposals. Five failed sign-ins lock that username for a minute. Every change records who made it, and **Reset data** never touches accounts.

---

## 6. AI Copilot

- **Grounded by tools, not fine-tuning or RAG.** 22 function-calling tools query the live database through the *same* metrics engine as the dashboard, so the Copilot's numbers can't disagree with the screens, and the next answer reflects any change immediately.
- **Read tools:** `get_overview`, `get_funnel` (filter by campaign, owner or industry), `compare_campaigns`, `get_pipeline`, `get_breakdown`, `get_trend`, `compare_dates`, `get_brand`, `list_tasks`, `list_cash_and_decisions`, `get_definitions_and_rules`, `get_growth_plan`.
- **What-if:** `simulate_plan` changes base or stretch inputs **without saving** and returns signed deals and cash before and after.
- **Exact arithmetic:** `calculate`, so the model never does math in its head. **Fallback:** `run_readonly_sql`, a single SELECT in a READ ONLY transaction against de-duplicated views (200 rows max, write keywords blocked).
- **Actions only after you confirm:** `propose_create_task`, `propose_update_task`, `propose_stage_change`, `propose_cash_receipt`, and the admin-only `propose_decision`, `propose_plan_update` and `propose_bet_update`. Each is validated and permission-checked, then shown with **Confirm / Dismiss**. Nothing is written until you confirm, and the outcome is passed back to the model.
- **Honesty rules:**
  - Every number comes from a tool.
  - Evidence and assumptions are labelled separately.
  - When the data can't answer (loss reasons, bank receipts, causal uplift, social metrics), the Copilot says so, names the data that would be needed, and gives the closest supported answer.
  - Every answer ends with the tools and date it used, and "Data used" shows the raw tool calls.
- **Follow-ups:** the conversation, including tool calls, is sent with each turn. **Ask next** chips under each answer suggest up to 3 follow-ups: the model writes them from the numbers it just gave, and rules keyed to the tools used fill any gap. Action suggestions (create, save, log…) are styled as one-click dark chips. Admin-only actions are never suggested to members.
- **Model:** Gemini through Google AI Studio (`@google/genai`). The default is the auto-updating `gemini-flash-lite-latest` alias, with `gemini-flash-latest` as the fallback (override with `GEMINI_MODEL`). Pinned versions such as `gemini-2.5-flash` are retired for new keys, which broke every chat request before this change. Lite is first because on a free-tier key the full model often has no quota left (429) or stalls for 25–38 s before failing (504), while lite answers in under a second (measured directly against the API). Overload errors (503) are retried with backoff. A model that returns 429, 504 or 404 goes into a 10-minute cooldown and the other model is used, so one bad model can't slow down every question.

**Tested workflows (live Gemini):**
1. "Are we on track?" → 24 of 28 partnerships (gap of 4), 60 of 55 qualified, ₹22.4L confirmed, ₹0 logged. "Which campaigns should we stop?" → SC01, SC03 and SC06 (11, 12 and 10 opportunities, 0 confirmed), citing the stop rule. "Create tasks for the top 2 actions" → two task proposals, each assigned to that campaign's owner with a due date → **Confirm** → they appear under Tasks with origin "copilot". Each answer took about 3 s.
2. "Is our base target realistic? Which assumptions are aggressive?" → `get_growth_plan`: realistic, because most rates sit below last year's; the one aggressive input is the outbound win rate (15% vs 0 of 21).
3. "What if the warm win rate is only 50%?" → `simulate_plan`: base falls from ₹20,55,603 to ₹17,36,980 (−₹3,18,623), and signed deals from 28.5 to 24.0.
4. "Propose pausing B5" → `propose_bet_update` → Confirm → Growth Plan shows B5 paused, with ₹0.6L base at risk.
5. "What was the Instagram follower count of our sponsors?" → says the dataset doesn't track social metrics and lists what it does track.
6. "Are we on track?" → *Ask next* "Why is cash collected showing zero?" → a grounded answer (the dataset has no payment data), followed by new suggestions including "Propose logging a cash receipt".

---

## 7. How the metrics are calculated

Rules from the dataset's Read-me:
- **Snapshot date** = the end of the selected day in Asia/Kolkata. Only records at or before that moment count.
- **Duplicates removed:** 3 interactions, 1 qualification version and 2 opportunity versions re-imported with the same stable ID.
- **Full-state histories:** qualification and deal stage use the latest version at or before the date, never a sum of versions.
- A reply isn't qualification, qualification isn't a confirmed partnership, and **confirmed value isn't cash**.

| Funnel stage | Unit | Definition |
|---|---|---|
| Brands researched | brands | Created on or before the date |
| Reached | brands | Any source touch: outreach sent, warm intro received, or inbound form |
| Replied | brands | A contact replied (any classification) |
| Meeting held | brands | A discovery meeting actually took place |
| Qualified | brands | Latest qualification status = qualified |
| Opportunity | brands | At least one opportunity created |
| Proposal sent | deals | Reached proposal_sent or a later stage |
| Confirmed | deals | Latest stage = partner_confirmed |
| Cash collected | INR | Receipts logged in the app (the source has none) |

- **Attribution:** a brand counts toward the campaign that first sourced it; a deal toward its originating campaign. This is observational, not causal.
- **Targets:** the version in force at the date applies: launch plan 40 qualified / 20 partnerships, revised on 15 Mar to 55 / 28.
- **Projection (assumption):** confirmed + Σ(stage win probability × open deals), with prospecting 10%, contacted 20%, proposal 40%, negotiating 60%. After the event starts, the projection equals actual confirmed.
- **Simulated spend:** budget × the share of the campaign's planned window that has elapsed.
- **Growth Plan calibration (`lib/plan.ts`):** warm = SC02 + SC05, inbound = SC04, outbound = SC01 + SC03 + SC06. Actual rates are meetings ÷ reached, proposals ÷ meetings and signed ÷ proposals, recomputed for the selected date. An assumption is flagged *aggressive* if it is more than 5 pts above the actual rate, *conservative* if more than 5 pts below, and *thin evidence* if the sample is under 5.

---

## 8. Architecture

```
Next.js 15 (App Router, TypeScript, Tailwind 4, Recharts)
 ├─ app/                pages + REST API routes (app/api/*)
 ├─ lib/db.ts           DB adapter: Neon serverless Postgres (DATABASE_URL) or embedded PGlite (local)
 ├─ lib/seed.ts         schema + original dataset on first run; reset; in-place upgrade of older databases
 ├─ lib/data.ts         loads all tables (~2.5k rows) per request
 ├─ lib/metrics.ts      metrics engine: one source of truth for the dashboard AND the Copilot
 ├─ lib/plan.ts         growth plan: target model, calibration vs last year, ranked bets
 ├─ lib/rules.ts        scale / change / stop thresholds
 ├─ lib/actions.ts      every write, validated with zod and permission-checked
 ├─ lib/copilot/        Gemini function-calling loop, 22 tools, suggested follow-ups
 ├─ db/schema.sql       tables + de-duplicated views
 ├─ public/brand/       RISA Labs logo (light and dark)
 └─ data/               the original Sponsor Dataset.xlsx + JSON copies used for seeding
```

**Why this design:** the dataset is small, so the metrics are plain, testable TypeScript functions over in-memory data. The dashboard and the Copilot call the **same** functions, so their numbers can't disagree. Every write goes through one validated layer (`lib/actions.ts`) whether it comes from a form or a confirmed Copilot proposal.

---

## 9. Setup

**Hosted (the submitted link, https://risa-labs-apm-growth-eight.vercel.app):** Vercel (Hobby, functions in Singapore `sin1`, set in `vercel.json`) + Neon Postgres (free tier, Singapore), connected through the Vercel Marketplace. Pushes to `main` redeploy automatically. The database was seeded once before the first deploy with `scripts/seed-remote.ts`, so concurrent first requests never race to seed it. Set these environment variables: `DATABASE_URL` (Neon), `GEMINI_API_KEY`, `AUTH_SECRET` (16+ random characters), and optionally `ADMIN_PASSWORD` and `MEMBER_PASSWORD`. The first request creates the schema and seeds the original dataset.

**Local (Node 20+):**
```bash
npm install
cp .env.example .env.local     # only GEMINI_API_KEY matters locally
npm run demo                   # production build, then http://localhost:3000
npm run dev                    # for editing code (slower first page loads)
```
With `DATABASE_URL` empty, the app uses an embedded Postgres (PGlite) in `./.pglite-data`, so no database server is needed. On first start it restores `data/db-snapshot.tgz` if one is present (`npm run package` adds one to the zip); otherwise it builds the database from the dataset. Only one copy may run on it at a time. Stop the server with Ctrl+C so the database closes cleanly.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon connection string for hosted use; leave empty locally for PGlite |
| `GEMINI_API_KEY` | Google AI Studio key (free tier works) |
| `GEMINI_MODEL` | Optional model override (default `gemini-flash-lite-latest`, fallback `gemini-flash-latest`) |
| `AUTH_SECRET` | Signs session cookies; **required when hosted** |
| `ADMIN_PASSWORD`, `MEMBER_PASSWORD` | Demo-account passwords created on the first run |

Fonts (Inter, Space Grotesk) load from Google Fonts at runtime; offline, the app falls back to system fonts. **Data & Rules → Reset data** restores the original dataset at any time.

**Checks:**
```bash
npm run check:metrics -- 2025-03-20   # funnel, targets, campaigns and owners for a date
npm run test:tools                    # Copilot tools against a separate test DB, no Gemini calls
npx tsc --noEmit && npm run lint
```

---

## 10. Testing done

- **Metrics:** funnel, targets, campaign and owner numbers match an independent pandas calculation on the raw xlsx (24 confirmed, ₹22,40,000, 58 opportunities, latest stages, duplicates removed).
- **No leakage:** a stage change effective 5 Apr shows on 20 Apr but not on 4 Apr; a cash receipt dated 10 Apr counts on 20 Apr but not on 9 Apr.
- **Growth Plan:** the API returns ₹20,55,603 base and ₹54,47,981 stretch, matching the slides; bet scores 4.1 / 2.2 / 2.0 / 1.4 / 0.1 match slide 2. Saving warm win rate = 50% moves base to ₹17,36,980. An out-of-range value (500%) is rejected with 400 and a member's write with 403. Stopping B5 shows its ₹ at risk. A database created before the Growth Plan existed is upgraded in place.
- **Validation and safety:** unknown owners or campaigns, malformed dates and too-short titles are rejected; the Copilot can't propose an invalid or unpermitted action; the SQL tool blocks `DELETE`, multi-statement and injection attempts.
- **Copilot:** the six live workflows in section 6, plus a parsing test for suggested follow-ups (normal, bold, numbered, quoted and missing `NEXT` lines; the member filter).
- **UI:** the login, Command Center, Growth Plan, Campaigns, Pipeline, Tasks and Admin pages checked in a real browser (Edge via Playwright), including forced dark mode to confirm the app stays in its light theme.
- **Reset** restores the original state.

---

## 11. Tools used: what was reused, modified and verified

| Tool / plan | Used for |
|---|---|
| **Next.js 15, React 19, TypeScript, Tailwind CSS 4, Recharts, zod** (open source) | App framework, UI, charts, input validation |
| **Neon Postgres** (free tier) + `@neondatabase/serverless` | Hosted database |
| **PGlite** (`@electric-sql/pglite`, open source) | Embedded Postgres for local runs and tests |
| **Google AI Studio / Gemini** (free tier) + `@google/genai` | Copilot model with function calling |
| **Vercel** (Hobby) | Hosting |
| **Google Fonts** (Inter, Space Grotesk) | Typography in the app and slides |
| **pandas / openpyxl** | One-off xlsx → JSON seed conversion and an independent check of the metrics |
| **Claude Code** (Anthropic) | Pair-programming: code, tests, README and slide layout |
| **Claude (Slides artifact)** | The strategy deck (exported to PDF) |

**Reused:** the provided dataset (unchanged), the RISA Labs logo supplied with the assignment (used only to label this submission), and the `create-next-app` starter as the project skeleton. **Written for this brief:** everything else, including the metrics engine, growth-plan model, decision rules, Copilot tools and UI. **Verified:** every number in the slides and README was recomputed from the dataset or the model (section 10). All code was reviewed, type-checked, linted and run before submission.

---

## 12. Known limitations and what I'd do next

**Limitations**
- **Missing from the source:** spend, cash receipts and loss reasons. Spend is simulated, cash counts only receipts logged in the app, and loss reasons can't be analysed.
- **Stage win probabilities** for the projection are assumed, not fitted: there are too few closed deals per stage.
- **The Growth Plan is for the next festival**, so its "live evidence" is last year's matching campaigns. In the outbound lane, brands reached are summed per campaign, so a brand touched by two cold campaigns counts twice (148 vs 141 unique).
- **Edits are dated** to the end of the selected date; a later version in the source still wins after its own date, as the history model intends.
- **Auth is simple:** username and password with two roles, no SSO or 2FA. The sign-in throttle is in memory, so it isn't shared across serverless instances.
- **Gemini free tier:** rate limits apply, and Google may use free-tier prompts to improve its products. That's acceptable here because the data is synthetic.
- **Scale:** metrics are computed in memory per request. Fine for thousands of rows; at larger scale they should move to SQL views.

**Next steps with more time**
1. Log the new season's campaigns as real records linked to bets B1–B5, so bets are rated on their own data rather than last year's.
2. Fit stage win probabilities once there are enough closed deals, and show confidence intervals on the target.
3. Send collection reminders when a confirmed deal has no cash logged 14 days before the fest (the guardrail, automated).
4. Add an evaluation set for the Copilot: fixed questions with expected numbers, run on every change.
