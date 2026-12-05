import { getDb } from "@/db/client";
import { isCronAuthorized } from "@/lib/auth";
import { settlePending } from "@/lib/bets/settle";
import { getScores } from "@/lib/propline";

/** Daily job (vercel.json): refresh final scores, then settle bets. */
export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET ?? "")) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const scores = await getScores();
  const { settled } = await settlePending(await getDb(), new Date());
  return Response.json({ scores: { source: scores.source, notice: scores.notice }, settled });
}
