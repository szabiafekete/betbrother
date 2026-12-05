import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { STRATEGY_LABELS } from "@/components/slip";
import { BankrollChart } from "@/components/stats/bankroll-chart";
import { CalibrationChart } from "@/components/stats/calibration-chart";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getDb } from "@/db/client";
import { listBets, modelCheckRows } from "@/lib/bets/manage";
import { bankrollSeries, strategyStats, type StrategyRow } from "@/lib/bets/stats";
import { formatHuf, formatPct } from "@/lib/format";
import { calibration } from "@/lib/model/calibration";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Statisztika · BetBrother" };

export default function StatsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-lg" />}>
      <Stats />
    </Suspense>
  );
}

const signedHuf = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatHuf(Math.abs(n))}`;
const pct = (x: number | null) => (x === null ? "–" : formatPct(x));
const label = (s: StrategyRow["strategy"]) => (s === "all" ? "Összesen" : STRATEGY_LABELS[s]);

async function Stats() {
  await connection();
  const db = await getDb();
  const [bets, settings, checkRows] = await Promise.all([listBets(db, new Date()), getSettings(db), modelCheckRows(db)]);
  const summaries = bets.map((b) => ({ ...b, legs: b.legs.map((l) => ({ fairProbAtBet: l.fairProbAtBet, clv: l.clv })) }));
  const rows = strategyStats(summaries);
  const all = rows[0];
  const series = bankrollSeries(summaries, settings.bankroll);
  const check = calibration(checkRows);

  const cards = [
    { label: "Profit", value: signedHuf(all.profit), foot: `${formatHuf(all.staked)} tétből` },
    { label: "ROI", value: pct(all.roi), foot: "profit a feltett tét arányában" },
    { label: "Átlagos CLV", value: pct(all.avgClv), foot: all.avgClv === null ? "még nincs záró szorzóval lezárt fogadás" : "tartósan +2% felett jó jel" },
    { label: "Lezárt fogadások", value: String(all.settled), foot: `${all.open} még nyitott` },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 *:data-[slot=card]:shadow-xs md:gap-4 @5xl/main:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.label} className="gap-2 py-4 md:gap-4 md:py-6">
            <CardHeader className="px-4 md:px-6">
              <CardDescription>{c.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums">{c.value}</CardTitle>
            </CardHeader>
            <CardFooter className="px-4 text-xs text-muted-foreground md:px-6 md:text-sm">{c.foot}</CardFooter>
          </Card>
        ))}
      </div>

      <section className="flex flex-col gap-2" aria-labelledby="by-strategy">
        <h2 id="by-strategy" className="text-sm font-medium text-muted-foreground">
          Stratégiák szerint
        </h2>
        {bets.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Még nincs rögzített fogadás.</p>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Stratégia</TableHead>
                  <TableHead className="text-right">Profit</TableHead>
                  <TableHead className="text-right">ROI</TableHead>
                  <TableHead className="text-right">Találat</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Várt találat</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Átlagos CLV</TableHead>
                  <TableHead className="hidden text-right md:table-cell">Tét összesen</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Lezárt</TableHead>
                  <TableHead className="hidden text-right lg:table-cell">Nyitott</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.strategy} className={r.strategy === "all" ? "bg-muted/40 font-medium" : undefined}>
                    <TableCell>{label(r.strategy)}</TableCell>
                    <TableCell className="text-right tabular-nums">{signedHuf(r.profit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{pct(r.roi)}</TableCell>
                    <TableCell className="text-right tabular-nums">{pct(r.hitRate)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{pct(r.expectedHitRate)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{pct(r.avgClv)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">{formatHuf(r.staked)}</TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">{r.settled}</TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">{r.open}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
        <p className="max-w-prose text-sm text-muted-foreground">
          A várt találat a modell esélyeinek átlaga a fogadás pillanatában. Ha a valós találat hosszú távon alatta marad, a modell túl optimista. A CLV azt
          mutatja, mennyivel volt jobb a szorzód a kezdés előtti utolsó Tippmix-árnál (árrés nélkül); tartósan pozitív CLV a legjobb jel arra, hogy egy
          stratégia működik.
        </p>
      </section>

      <div className="grid items-start gap-4 @5xl/main:grid-cols-[3fr_2fr] md:gap-6">
        {series.length < 2 ? (
          <Card>
            <CardHeader>
              <CardTitle>Bankroll</CardTitle>
              <CardDescription>A grafikon az első lezárt fogadás után jelenik meg.</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <BankrollChart points={series} start={settings.bankroll} />
        )}
        {check.n === 0 || check.brier === null ? (
          <Card>
            <CardHeader>
              <CardTitle>A modell ellenőrzése</CardTitle>
              <CardDescription>Az első lejátszott meccs után látod itt, mennyire pontos a modell.</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <CalibrationChart buckets={check.buckets} brier={check.brier} n={check.n} />
        )}
      </div>
    </>
  );
}
