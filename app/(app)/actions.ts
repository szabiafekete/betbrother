"use server";

import { getDb } from "@/db/client";
import { insertBet } from "@/lib/bets/repo";
import { validateBet } from "@/lib/bets/validate";
import { getOdds } from "@/lib/propline";

export type RefreshResult = { status: "fresh" | "recent" | "blocked" | "error"; fetchedAt: string | null };

export async function refreshOdds(): Promise<RefreshResult> {
  try {
    const r = await getOdds({ force: true });
    const fetchedAt = r.fetchedAt?.toISOString() ?? null;
    if (r.notice === "blocked") return { status: "blocked", fetchedAt };
    if (r.notice === "error") return { status: "error", fetchedAt };
    return { status: r.source === "api" ? "fresh" : "recent", fetchedAt };
  } catch (err) {
    console.error("manual refresh failed", err);
    return { status: "error", fetchedAt: null };
  }
}

export type CreateBetResult = { ok: true; id: number } | { ok: false; errors: Record<string, string> };

export async function createBet(input: unknown): Promise<CreateBetResult> {
  const checked = validateBet(input);
  if (!checked.ok) return checked;
  try {
    return { ok: true, id: await insertBet(await getDb(), checked.value) };
  } catch (err) {
    console.error("saving bet failed", err);
    return { ok: false, errors: { form: "A fogadást nem sikerült menteni. Próbáld újra." } };
  }
}
