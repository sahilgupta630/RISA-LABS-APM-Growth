import { handle } from "@/lib/api";
import { updateBet } from "@/lib/actions";

export const dynamic = "force-dynamic";

/** Admin: update a bet's confidence, team-weeks, status, owner or note. The ranking recomputes on the next read. */
export const POST = handle(async (db, me, req: Request) => updateBet(db, me, await req.json()), "admin");
