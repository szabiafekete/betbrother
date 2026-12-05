"use server";

import { requireSession } from "@/lib/auth-server";
import { getDb } from "@/db/client";
import { deleteBet, manualSettle } from "@/lib/bets/manage";

const STATUSES = ["won", "lost", "push", "void", "pending"] as const;
type ManualStatus = (typeof STATUSES)[number];

export async function settleBetByHand(id: number, status: ManualStatus): Promise<{ ok: boolean }> {
  await requireSession();
  if (!Number.isInteger(id) || !STATUSES.includes(status)) return { ok: false };
  await manualSettle(await getDb(), id, status, new Date());
  return { ok: true };
}

export async function removeBet(id: number): Promise<{ ok: boolean }> {
  await requireSession();
  if (!Number.isInteger(id)) return { ok: false };
  await deleteBet(await getDb(), id);
  return { ok: true };
}
