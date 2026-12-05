"use client";

import { PlusIcon } from "lucide-react";
import { useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { priceLine, type LineInput } from "@/lib/analysis/lines";
import type { GameView } from "@/lib/analysis/view";
import { formatHuf, formatOdds, formatPct, formatSigned, formatTime, parseLine, parseOdds } from "@/lib/format";
import type { Settings } from "@/lib/settings";
import type { PricePoint } from "@/lib/slate/store";
import type { SlipLeg } from "../slip";

type Market = "spreads" | "totals";
const half = (x: number) => Math.round(x * 2) / 2;
const oneDecimal = (x: number) => x.toFixed(1).replace(".", ",");

export function GameDetails({ game, history, settings, onAdd }: { game: GameView; history: PricePoint[]; settings: Settings; onAdd: (leg: SlipLeg) => void }) {
  const [home, away] = game.sides;
  const favourite = game.expectedMargin >= 0 ? home.team : away.team;
  return (
    <div className="grid gap-4 py-2 lg:grid-cols-[minmax(12rem,1fr)_minmax(14rem,1.2fr)_2fr]">
      <dl className="grid content-start gap-3 text-sm">
        {game.modelReady ? (
          <>
            <div>
              <dt className="text-muted-foreground">Várható különbség</dt>
              <dd className="font-medium">
                {favourite} {formatSigned(Math.abs(game.expectedMargin))} pont
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Várható összpontszám</dt>
              <dd className="font-medium tabular-nums">{oneDecimal(game.expectedTotal)}</dd>
            </div>
          </>
        ) : (
          <p className="text-muted-foreground">A modellnek még nincs adata ehhez a meccshez.</p>
        )}
      </dl>
      <div className="text-sm">
        <h3 className="mb-2 font-medium">Tippmix-szorzó változása</h3>
        <ul className="grid gap-2">
          {[home.team, away.team].map((team) => {
            const points = history.filter((p) => p.outcome === team);
            return (
              <li key={team} className="grid">
                <span className="text-muted-foreground">{team}</span>
                {points.length === 0 ? (
                  <span className="text-muted-foreground">még nincs adat</span>
                ) : (
                  <span className="tabular-nums">
                    {points.map((p, k) => (
                      <span key={p.at}>
                        {k > 0 && <span aria-hidden="true"> → </span>}
                        <span className="font-medium">{formatOdds(p.price)}</span> <span className="text-xs text-muted-foreground">{formatTime(p.at)}</span>
                      </span>
                    ))}
                    {points.length === 1 && <span className="text-xs text-muted-foreground"> óta változatlan</span>}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <LineForm game={game} settings={settings} onAdd={onAdd} />
    </div>
  );
}

function LineForm({ game, settings, onAdd }: { game: GameView; settings: Settings; onAdd: (leg: SlipLeg) => void }) {
  const id = useId();
  const [home, away] = game.sides;
  const [market, setMarket] = useState<Market>("spreads");
  const [side, setSide] = useState<string>("home");
  const [lineText, setLineText] = useState("");
  const [oddsText, setOddsText] = useState("");

  const line = parseLine(lineText);
  const odds = parseOdds(oddsText);
  const lineOk = line !== null && Number.isInteger(line * 2) && (market === "spreads" || line > 0);
  const input: LineInput | null =
    lineOk && odds !== null
      ? market === "spreads"
        ? { market, side: side as "home" | "away", line: line as number, odds }
        : { market, side: side as "over" | "under", line: line as number, odds }
      : null;
  const prediction = { expectedMargin: game.expectedMargin, expectedTotal: game.expectedTotal, homeWinProb: home.modelProb, lowData: game.lowData };
  const price = input && game.modelReady ? priceLine(input, prediction, settings) : null;
  const placeholder = market === "spreads" ? formatSigned(half(side === "home" ? -game.expectedMargin : game.expectedMargin)) : oneDecimal(half(game.expectedTotal));

  const add = () => {
    if (!input || !price) return;
    const team = side === "home" ? home.team : away.team;
    const shown = market === "spreads" ? formatSigned(input.line) : oneDecimal(input.line);
    onAdd({
      key: `${game.id}|${market}`,
      eventId: game.id,
      market,
      selection: market === "spreads" ? team : side === "over" ? "Over" : "Under",
      point: input.line,
      label: market === "spreads" ? `${team} ${shown}` : `${side === "over" ? "Több" : "Kevesebb"} mint ${shown}`,
      game: `${home.team} – ${away.team}`,
      odds: oddsText.trim(),
      modelProb: price.prob,
      valueFlag: price.ev >= settings.evThreshold,
    });
    setLineText("");
    setOddsText("");
  };

  return (
    <Card className="gap-4 py-4 shadow-none">
      <CardHeader className="px-4">
        <CardTitle className="text-sm">Hendikep vagy összpontszám</CardTitle>
        <CardDescription>Írd be a Tippmix vonalát és szorzóját.</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <form className="grid gap-3" onSubmit={(e) => (e.preventDefault(), add())}>
          <ToggleGroup
            type="single"
            variant="outline"
            value={market}
            onValueChange={(v) => {
              if (!v) return;
              setMarket(v as Market);
              setSide(v === "spreads" ? "home" : "over");
              setLineText("");
            }}
            aria-label="Piac"
            className="w-fit"
          >
            <ToggleGroupItem value="spreads">Hendikep</ToggleGroupItem>
            <ToggleGroupItem value="totals">Összpontszám</ToggleGroupItem>
          </ToggleGroup>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_6rem] sm:items-end 2xl:grid-cols-[minmax(0,1fr)_6rem_6rem_auto]">
            <div className="col-span-2 grid gap-1.5 sm:col-span-1">
              <Label htmlFor={`${id}-side`}>{market === "spreads" ? "Csapat" : "Irány"}</Label>
              <Select value={side} onValueChange={setSide}>
                <SelectTrigger id={`${id}-side`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {market === "spreads" ? (
                    <>
                      <SelectItem value="home">{home.team}</SelectItem>
                      <SelectItem value="away">{away.team}</SelectItem>
                    </>
                  ) : (
                    <>
                      <SelectItem value="over">Több</SelectItem>
                      <SelectItem value="under">Kevesebb</SelectItem>
                    </>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-line`}>Vonal</Label>
              <Input id={`${id}-line`} inputMode="decimal" value={lineText} onChange={(e) => setLineText(e.target.value)} placeholder={placeholder} aria-invalid={lineText !== "" && !lineOk} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-odds`}>Szorzó</Label>
              <Input id={`${id}-odds`} inputMode="decimal" value={oddsText} onChange={(e) => setOddsText(e.target.value)} placeholder="1,87" aria-invalid={oddsText !== "" && odds === null} />
            </div>
            <Button type="submit" disabled={!price} className="col-span-2 w-full sm:col-span-3 sm:w-fit 2xl:col-span-1">
              <PlusIcon /> Szelvényre
            </Button>
          </div>
          {lineText !== "" && !lineOk && <p className="text-sm text-destructive">A vonal 0,5-ös lépésekben adható meg, például −4,5 vagy 221,5.</p>}
          {oddsText !== "" && odds === null && <p className="text-sm text-destructive">Európai szorzót adj meg, például 1,85.</p>}
          {!game.modelReady && <p className="text-sm text-muted-foreground">A modell adatai nélkül nem tudok esélyt számolni.</p>}
          {price && (
            <dl className="grid grid-cols-2 gap-3 rounded-md bg-muted/50 p-3 text-sm sm:grid-cols-4" aria-live="polite">
              <div>
                <dt className="text-muted-foreground">Modell esély</dt>
                <dd className="font-semibold tabular-nums">{formatPct(price.prob)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Fair szorzó</dt>
                <dd className="font-semibold tabular-nums">{formatOdds(price.fairOdds)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Value</dt>
                <dd className="font-semibold tabular-nums">
                  {price.ev >= settings.evThreshold ? <Badge className="bg-emerald-700 text-white tabular-nums dark:bg-emerald-400 dark:text-emerald-950">{formatPct(price.ev)}</Badge> : formatPct(price.ev)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Javasolt tét</dt>
                <dd className="font-semibold tabular-nums">{price.kellyStake > 0 ? formatHuf(price.kellyStake) : "–"}</dd>
              </div>
            </dl>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
