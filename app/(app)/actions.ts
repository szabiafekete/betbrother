"use server";

import { requireSession } from "@/lib/auth-server";
import { getDb } from "@/db/client";
import { insertBet } from "@/lib/bets/repo";
import { checkSelections } from "@/lib/bets/selection";
import { validateBet } from "@/lib/bets/validate";
import { getOdds } from "@/lib/propline";

export type RefreshResult = { status: "fresh" | "recent" | "blocked" | "error"; fetchedAt: string | null };

export async function refreshOdds(): Promise<RefreshResult> {
  await requireSession();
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
  await requireSession();
  const checked = validateBet(input);
  if (!checked.ok) return checked;
  try {
    const db = await getDb();
    const wrong = await checkSelections(db, checked.value.legs);
    if (Object.keys(wrong).length) return { ok: false, errors: { ...wrong, legs: Object.values(wrong)[0] } };
    return { ok: true, id: await insertBet(db, checked.value) };
  } catch (err) {
    console.error("saving bet failed", err);
    return { ok: false, errors: { form: "A fogadást nem sikerült menteni. Próbáld újra." } };
  }
}
