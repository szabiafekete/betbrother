"use client";

import { ChevronDownIcon } from "lucide-react";
import { CartesianGrid, ReferenceLine, Scatter, ScatterChart, XAxis, YAxis, ZAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPct } from "@/lib/format";
import type { Bucket } from "@/lib/model/calibration";

const config = { actual: { label: "Valós arány", color: "var(--primary)" } } satisfies ChartConfig;
const band = (b: Bucket) => `${Math.round(b.from * 100)}–${Math.round(b.to * 100)}%`;

export function CalibrationChart({ buckets, brier, n }: { buckets: Bucket[]; brier: number; n: number }) {
  const data = buckets.map((b) => ({ ...b, x: b.predicted * 100, y: b.actual * 100 }));
  return (
    <Card>
      <CardHeader>
        <CardTitle>A modell ellenőrzése</CardTitle>
        <CardDescription>
          Brier-pontszám: {brier.toFixed(3).replace(".", ",")} ({n} meccs). 0 a tökéletes, 0,25 annyi, mintha minden meccsre 50%-ot mondana. Minél közelebb
          esnek a pontok a szaggatott átlóhoz, annál pontosabb a modell.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <ChartContainer role="figure" config={config} className="aspect-square max-h-96 w-full max-w-md" aria-label="Modell esélye a valós győzelmi aránnyal szemben, 10 százalékos sávokban">
          <ScatterChart margin={{ left: 4, right: 12, top: 8, bottom: 16 }}>
            <CartesianGrid />
            <XAxis type="number" dataKey="x" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} label={{ value: "Modell esélye", position: "insideBottom", offset: -10 }} />
            <YAxis type="number" dataKey="y" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} width={56} label={{ value: "Valós arány", angle: -90, position: "insideLeft", offset: 4 }} />
            <ZAxis type="number" dataKey="n" range={[60, 260]} />
            <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 100, y: 100 }]} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
            <ChartTooltip
              cursor={false}
              content={({ active, payload }) => {
                const b = active && payload?.[0]?.payload as (Bucket & { x: number }) | undefined;
                if (!b) return null;
                return (
                  <div className="grid gap-0.5 rounded-lg border bg-background px-2.5 py-1.5 text-xs shadow-xl">
                    <span className="font-medium">{band(b)} sáv</span>
                    <span>Modell átlaga: {formatPct(b.predicted)}</span>
                    <span>Valóság: {formatPct(b.actual)}</span>
                    <span className="text-muted-foreground">{b.n} meccs</span>
                  </div>
                );
              }}
            />
            <Scatter data={data} fill="var(--color-actual)" isAnimationActive={false} />
          </ScatterChart>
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
                  <TableHead>Sáv</TableHead>
                  <TableHead className="text-right">Modell átlaga</TableHead>
                  <TableHead className="text-right">Valóság</TableHead>
                  <TableHead className="text-right">Meccs</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {buckets.map((b) => (
                  <TableRow key={b.from}>
                    <TableCell>{band(b)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatPct(b.predicted)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatPct(b.actual)}</TableCell>
                    <TableCell className="text-right tabular-nums">{b.n}</TableCell>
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
