# Sponsor Growth Center: reviewer guide

RISA Labs Growth APM assignment · Challenge B (sponsorship cash) · Mumbai · Sahil Kumar Gupta, 23ME10106, IIT Kharagpur

## Open it

**Live product: https://risa-labs-apm-growth-eight.vercel.app**. Nothing to install. (Hosted on Vercel in Singapore with a Neon Postgres database; the first page load after a quiet spell can take a few seconds while the server wakes up.)

| Username | Password | Role | What they see |
|---|---|---|---|
| `admin` | `admin123` | Admin (growth lead) | Command Center, Growth Plan, Admin console, every member's dashboard; can change everything |
| `meera` | `team123` | Team member (Meera Iyer) | Own "My dashboard"; read-only team views; can change only her own deals and tasks |
| `riya`, `kabir`, `nisha` | `team123` | Team members | Same as above, for their own deals |

## Things to try (about 5 minutes)

1. **Command Center:** read the status line at the top, then change **Data as of** to 10 Mar. Every number recalculates, nothing from later dates leaks in, and the rules flag channels mid-campaign.
2. **Growth Plan:** the strategy slides as live data. Change a win rate and watch the ₹20.6L base target update before you save. Every assumption is flagged against last year's actual rate (only the outbound win rate is "aggressive").
3. **Copilot**, in this order:
   - "Are we on track?" → "Which campaigns should we stop?" → "Create tasks for the top 2 actions" → **Confirm**. The tasks appear under Tasks.
   - "What if our warm win rate is only 50%?" → a what-if on the plan, nothing saved.
   - "What was the Instagram follower count of our sponsors?" → it says the data can't answer that and offers what it can.
   - Click any **Ask next** chip under an answer to follow up.
4. **Pipeline & Cash:** open a confirmed deal and log a cash receipt. "Cash collected" updates on the dashboard, in Campaigns and in the Copilot's answers.
5. **Sign in as `meera`:** her dashboard shows only her deals. Try changing someone else's deal; it's refused.

**Data & Rules → Reset data** (admin) restores the original dataset at any time.

## Run it locally instead (optional)

Requires Node.js 20+.
```bash
npm install
npm run demo        # builds once (1–3 min), then serves http://localhost:3000
```
Put `GEMINI_API_KEY=<your key>` in `.env.local` for the Copilot (free key: https://aistudio.google.com/apikey). Without a database URL, the app uses an embedded Postgres built from the dataset on first start, so no database server is needed. Run one copy at a time and stop it with Ctrl+C.

`README.md` has the full write-up: research, the target model and its calculations, sourced facts vs assumptions, the prioritisation framework, experiment thresholds, architecture, testing, tools used and limitations.
