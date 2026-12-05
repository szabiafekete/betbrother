import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BetList } from "@/components/bets/bet-list";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/db/client";
import { listBets } from "@/lib/bets/manage";

export const metadata: Metadata = { title: "Fogadásaim · BetBrother" };

export default function BetsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <Bets />
    </Suspense>
  );
}

async function Bets() {
  await connection();
  return <BetList bets={await listBets(await getDb(), new Date())} />;
}
