// One-off: create the schema and load the original dataset into the database at DATABASE_URL
// (e.g. a fresh Neon database) before the first deploy, so concurrent first requests never race to seed it.
//   DATABASE_URL=... node --import tsx scripts/seed-remote.ts
import { getDb } from "../lib/db";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the target database first.");
  const db = await getDb(); // runs the schema + seedIfEmpty, exactly as the app does on first request
  const [c] = await db.query<Record<string, number>>(
    `SELECT (SELECT count(*) FROM brands)::int AS brands, (SELECT count(*) FROM opportunities)::int AS deals,
            (SELECT count(*) FROM interactions)::int AS interactions, (SELECT count(*) FROM tasks)::int AS tasks,
            (SELECT count(*) FROM app_users)::int AS users, (SELECT count(*) FROM plan_inputs)::int AS plan_inputs,
            (SELECT count(*) FROM plan_bets)::int AS plan_bets`,
  );
  console.log(`${db.kind}:`, c);
}

main().catch((e) => { console.error(e); process.exit(1); });
