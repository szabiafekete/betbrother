"use client";

import { ChevronDownIcon } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, formatHuf } from "@/lib/format";

type Point = { date: string | null; bankroll: number };
const config = { bankroll: { label: "Bankroll", color: "var(--primary)" } } satisfies ChartConfig;
const compact = new Intl.NumberFormat("hu-HU", { notation: "compact", maximumFractionDigits: 1 });

export function BankrollChart({ points, start }: { points: Point[]; start: number }) {
  const data = points.map((p, i) => ({ n: i, bankroll: p.bankroll, label: p.date ? formatDateTime(p.date) : "Kezdés" }));
  const last = points.at(-1)?.bankroll ?? start;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Bankroll</CardTitle>
        <CardDescription>
          {formatHuf(start)} → {formatHuf(last)}, {points.length - 1} lezárt fogadás. A szaggatott vonal a kezdő bankroll.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <ChartContainer role="figure" config={config} className="aspect-auto h-64 w-full" aria-label={`Bankroll grafikon: ${formatHuf(start)}-ról ${formatHuf(last)}-ra`}>
          <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
            <defs>
              <linearGradient id="fillBankroll" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-bankroll)" stopOpacity={0.25} />
                <stop offset="95%" stopColor="var(--color-bankroll)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="n" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={(n) => `${n}.`} />
            <YAxis width={76} tickLine={false} axisLine={false} tickFormatter={(v) => `${compact.format(v)} Ft`} domain={["auto", "auto"]} />
            <ReferenceLine y={start} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.label ?? ""}
                  formatter={(value) => (
                    <span className="flex w-full justify-between gap-4">
                      <span className="text-muted-foreground">Bankroll</span>
                      <span className="font-medium tabular-nums">{formatHuf(Number(value))}</span>
                    </span>
                  )}
                />
              }
            />
            <Area dataKey="bankroll" type="linear" isAnimationActive={false} stroke="var(--color-bankroll)" strokeWidth={2} fill="url(#fillBankroll)" />
          </AreaChart>
        </ChartContainer>
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="w-fit">
              Táblázat <ChevronDownIcon />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Lezárva</TableHead>
                  <TableHead className="text-right">Bankroll</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((d) => (
                  <TableRow key={d.n}>
                    <TableCell>{d.n}</TableCell>
                    <TableCell>{d.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatHuf(d.bankroll)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}
