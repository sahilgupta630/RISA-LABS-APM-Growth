import { handle, asOfParam } from "@/lib/api";
import { loadDataset } from "@/lib/data";
import { istDate } from "@/lib/metrics";
import { loadPlan, computePlan } from "@/lib/plan";
import { updatePlanInputs } from "@/lib/actions";

export const dynamic = "force-dynamic";

/** The growth plan: target model (base/stretch), calibration vs last year's actuals, ranked bets with live evidence. */
export const GET = handle(async (db, _me, req: Request) => {
  const [ds, plan] = await Promise.all([loadDataset(db), loadPlan(db)]);
  return computePlan(ds, asOfParam(req, istDate(ds.event.history_end)), plan);
});

/** Admin: save target-model inputs for one scenario. Body: { scenario, values: { key: number } } */
export const POST = handle(async (db, me, req: Request) => updatePlanInputs(db, me, await req.json()), "admin");
