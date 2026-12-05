import type { BetStatus, Market } from "@/db/schema";
import { formatSigned } from "@/lib/format";

const line = (x: number) => x.toFixed(1).replace(".", ",");

export function legLabel(leg: { market: Market; selection: string; point: number | null }): string {
  if (leg.market === "spreads") return `${leg.selection} ${formatSigned(leg.point ?? 0)}`;
  if (leg.market === "totals") return `${leg.selection === "Over" ? "Több" : "Kevesebb"} mint ${line(leg.point ?? 0)}`;
  return leg.selection;
}

const STATUS: Record<BetStatus, string> = {
  pending: "Függőben",
  won: "Nyert",
  lost: "Vesztett",
  push: "Visszajár",
  void: "Érvénytelen",
};

export const statusLabel = (s: BetStatus) => STATUS[s];
