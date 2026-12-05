import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { BetList } from "@/components/BetList";
import { getDb } from "@/db/client";
import { listBets } from "@/lib/bets/manage";
import styles from "@/components/BetList.module.css";

export const metadata: Metadata = { title: "Fogadásaim · BetBrother" };

export default function BetsPage() {
  return (
    <section aria-labelledby="bets-title">
      <h1 id="bets-title" className={styles.title}>
        Fogadásaim
      </h1>
      <Suspense fallback={<p className={styles.muted}>Fogadások betöltése…</p>}>
        <Bets />
      </Suspense>
    </section>
  );
}

async function Bets() {
  await connection();
  const bets = await listBets(await getDb(), new Date());
  return <BetList bets={bets} />;
}
