"use client";

import { ChevronDownIcon, InfoIcon, PlusIcon, RefreshCwIcon, CheckIcon, TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { refreshOdds, type RefreshResult } from "@/app/(app)/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { sortGames, type GameView, type SideView, type View } from "@/lib/analysis/view";
import { formatDateTime, formatHuf, formatOdds, formatPct, formatTime, teamNickname } from "@/lib/format";
import type { SlateData } from "@/lib/slate/load";
import { cn } from "@/lib/utils";
import type { SlipLeg } from "../slip";
import { TeamLogo } from "../team-logo";
import { BetSlip } from "./bet-slip";
import { GameDetails } from "./game-details";
import { SectionCards } from "./section-cards";

function groupByNight(games: GameView[]) {
  const nights = [...new Set([...games].sort((a, b) => a.commenceIso.localeCompare(b.commenceIso)).map((g) => g.nbaDate))];
  return nights.map((d) => ({ date: d, label: games.find((g) => g.nbaDate === d)!.night, games: games.filter((g) => g.nbaDate === d) }));
}

function nextResetTime(): string {
  const now = new Date();
  return formatTime(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString());
}

const since = (fetchedAt: string | null) => (fetchedAt ? ` A szorzók ${formatDateTime(fetchedAt)}-kor frissültek utoljára.` : "");

function refreshToast(r: RefreshResult) {
  if (r.status === "fresh") toast.success("Friss Tippmix-szorzók betöltve.");
  else if (r.status === "recent") toast.info(`Két percen belül nem kérek újra.${since(r.fetchedAt)}`);
  else if (r.status === "blocked") toast.warning(`Elfogyott a mai kérés-keret, ${nextResetTime()}-kor újraindul.${since(r.fetchedAt)}`);
  else toast.error(`A PropLine most nem válaszol.${since(r.fetchedAt)}`);
}

export function SlateView({ games, history, settings, notice, fetchedAt, openBets, requestsToday }: SlateData) {
  const router = useRouter();
  const [view, setView] = useState<View>("model");
  const [onlyValue, setOnlyValue] = useState(false);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [slip, setSlip] = useState<SlipLeg[]>([]);
  const [refreshing, startRefresh] = useTransition();

  const modelReady = games.length === 0 || games.some((g) => g.modelReady);
  const valueTips = games.reduce((n, g) => n + g.sides.filter((s) => s.flags.includes("value")).length, 0);
  const groups = useMemo(() => {
    const shown = onlyValue ? games.filter((g) => g.sides.some((s) => s.flags.includes("value"))) : games;
    return groupByNight(sortGames(shown, view));
  }, [games, onlyValue, view]);

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const addLeg = (leg: SlipLeg) =>
    setSlip((prev) => {
      const same = prev.find((l) => l.key === leg.key);
      if (same && same.selection === leg.selection && same.point === leg.point) return prev.filter((l) => l.key !== leg.key);
      return [...prev.filter((l) => l.key !== leg.key), leg];
    });

  const sideLeg = (g: GameView, s: SideView): SlipLeg => ({
    key: `${g.id}|h2h`,
    eventId: g.id,
    market: "h2h",
    selection: s.team,
    point: null,
    label: s.team,
    game: `${g.sides[0].team} – ${g.sides[1].team}`,
    odds: s.tippmixOdds === null ? "" : formatOdds(s.tippmixOdds),
    modelProb: g.modelReady ? s.modelProb : null,
    valueFlag: s.flags.includes("value"),
  });

  const onRefresh = () =>
    startRefresh(async () => {
      refreshToast(await refreshOdds());
      router.refresh();
    });

  return (
    <>
      <SectionCards
        games={games.length}
        valueTips={valueTips}
        evThreshold={settings.evThreshold}
        openBets={openBets}
        requestsToday={requestsToday}
        fetchedAt={fetchedAt}
        resetAt={nextResetTime()}
      />

      {notice && (
        <Alert variant={notice === "error" ? "destructive" : "default"}>
          <TriangleAlertIcon />
          <AlertTitle>{notice === "blocked" ? "Elfogyott a mai kérés-keret" : "A PropLine most nem válaszol"}</AlertTitle>
          <AlertDescription>
            A tárolt szorzókat látod.{since(fetchedAt)}
            {notice === "blocked" && ` A keret ${nextResetTime()}-kor újraindul.`}
          </AlertDescription>
        </Alert>
      )}
      {!modelReady && (
        <Alert>
          <InfoIcon />
          <AlertTitle>A modellnek még nincs adata</AlertTitle>
          <AlertDescription>Az első eredménylekérés után számol esélyt, value-t és tétet. Addig csak a Tippmix-szorzókat és az árrést látod.</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => v && setView(v as View)} aria-label="Nézet">
          <ToggleGroupItem value="model" className="px-3">Modell</ToggleGroupItem>
          <ToggleGroupItem value="tippmix" className="px-3">Tippmix</ToggleGroupItem>
        </ToggleGroup>
        <div className="flex items-center gap-2">
          <Checkbox id="only-value" checked={onlyValue} onCheckedChange={(c) => setOnlyValue(c === true)} />
          <Label htmlFor="only-value">Csak value</Label>
        </div>
        <Button variant="outline" size="sm" className="ml-auto" onClick={onRefresh} disabled={refreshing}>
          <RefreshCwIcon className={cn(refreshing && "animate-spin motion-reduce:animate-none")} />
          {refreshing ? "Frissítés…" : "Frissítés"}
        </Button>
      </div>

      {groups.length === 0 && (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {onlyValue ? "Most egyik meccsen sincs value a beállított küszöb felett." : "A következő 36 órában nincs NBA-meccs."}
        </p>
      )}

      {groups.map((group) => (
        <section key={group.date} className="flex flex-col gap-2" aria-labelledby={`night-${group.date}`}>
          <h2 id={`night-${group.date}`} className="text-sm font-medium text-muted-foreground">
            {group.label}
          </h2>
          <div className="overflow-hidden rounded-lg border">
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead className="hidden w-16 sm:table-cell">Kezdés</TableHead>
                  <TableHead>Csapat</TableHead>
                  {view === "model" ? (
                    <>
                      <TableHead className="hidden text-right sm:table-cell">Modell</TableHead>
                      <TableHead className="hidden text-right md:table-cell">Fair</TableHead>
                      <TableHead className="text-right">Tippmix</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead className="hidden text-right md:table-cell">Javasolt tét</TableHead>
                    </>
                  ) : (
                    <>
                      <TableHead className="text-right">Tippmix</TableHead>
                      <TableHead className="hidden text-right sm:table-cell">Fair esély</TableHead>
                      <TableHead className="hidden text-right md:table-cell">Fair szorzó</TableHead>
                      <TableHead className="text-right">Árrés</TableHead>
                    </>
                  )}
                  <TableHead className="w-10">
                    <span className="sr-only">Szelvény</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.games.map((g) => {
                  const expanded = open.has(g.id);
                  return (
                    <Fragment key={g.id}>
                      {g.sides.map((s, i) => {
                        const onSlip = slip.some((l) => l.key === `${g.id}|h2h` && l.selection === s.team);
                        return (
                          <TableRow key={s.team} className={cn("hover:bg-transparent has-aria-expanded:bg-transparent", i === 0 ? "border-b-0" : expanded ? "border-b-0" : "")}>
                            {i === 0 && (
                              <TableCell rowSpan={2} className="hidden align-top sm:table-cell">
                                <div className="flex flex-col items-start gap-1">
                                  <span className="font-mono text-sm font-medium tabular-nums">{g.time}</span>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-7"
                                    aria-expanded={expanded}
                                    aria-controls={`details-${g.id}`}
                                    aria-label={expanded ? "Részletek bezárása" : "Részletek"}
                                    onClick={() => toggleOpen(g.id)}
                                  >
                                    <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
                                  </Button>
                                </div>
                              </TableCell>
                            )}
                            <TableCell className="max-w-0 min-w-24 whitespace-normal sm:min-w-28">
                              {i === 0 && (
                                <div className="mb-1 flex items-center gap-1 sm:hidden">
                                  <span className="font-mono text-xs font-medium tabular-nums">{g.time}</span>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-6"
                                    aria-expanded={expanded}
                                    aria-controls={`details-${g.id}`}
                                    aria-label={expanded ? "Részletek bezárása" : "Részletek"}
                                    onClick={() => toggleOpen(g.id)}
                                  >
                                    <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
                                  </Button>
                                </div>
                              )}
                              <TeamCell side={s} home={i === 0} lowData={i === 0 && g.lowData && g.modelReady} view={view} ready={g.modelReady} />
                            </TableCell>
                            {view === "model" ? (
                              <ModelCells side={s} ready={g.modelReady} evThreshold={settings.evThreshold} />
                            ) : (
                              <TippmixCells side={s} margin={i === 0 ? g.tippmixMargin : undefined} />
                            )}
                            <TableCell className="text-right">
                              <Button
                                variant={onSlip ? "default" : "outline"}
                                size="icon"
                                className="size-8"
                                aria-pressed={onSlip}
                                aria-label={`${s.team} ${onSlip ? "levétele a szelvényről" : "szelvényre"}`}
                                disabled={s.tippmixOdds === null}
                                onClick={() => addLeg(sideLeg(g, s))}
                              >
                                {onSlip ? <CheckIcon /> : <PlusIcon />}
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {expanded && (
                        <TableRow id={`details-${g.id}`} className="hover:bg-transparent">
                          <TableCell colSpan={view === "model" ? 8 : 7} className="whitespace-normal">
                            <GameDetails game={g} history={history[g.id] ?? []} settings={settings} onAdd={addLeg} />
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      ))}

      {slip.length > 0 && <div aria-hidden="true" className="h-16" />}
      <BetSlip legs={slip} settings={settings} onChange={setSlip} onSaved={() => (setSlip([]), router.refresh())} />
    </>
  );
}

function TeamCell({ side, home, lowData, view, ready }: { side: SideView; home: boolean; lowData: boolean; view: View; ready: boolean }) {
  const phoneFigure =
    view === "model" ? (ready ? `Modell ${formatPct(side.modelProb)}` : null) : side.tippmixFairProb === null ? null : `Fair ${formatPct(side.tippmixFairProb)}`;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <TeamLogo team={side.team} />
        <span className="font-medium">
          <span className="hidden sm:inline">{side.team}</span>
          <span className="sm:hidden" aria-hidden="true">
            {teamNickname(side.team)}
          </span>
          <span className="sr-only sm:hidden">{side.team}</span>
        </span>
        <span className="sr-only">{home ? "(hazai)" : "(vendég)"}</span>
        {home && (
          <Badge variant="outline" className="px-1 text-[10px]" aria-hidden="true">
            H
          </Badge>
        )}
        {side.flags.includes("b2b") && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge className="bg-amber-400 text-amber-950" tabIndex={0}>
                B2B
              </Badge>
            </TooltipTrigger>
            <TooltipContent>Tegnap is játszott, a modell 2 ponttal rontja az esélyét.</TooltipContent>
          </Tooltip>
        )}
        {side.logged && (
          <Badge variant="secondary">
            Rögzítve
          </Badge>
        )}
        {lowData && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge variant="outline" tabIndex={0}>
                kevés adat
              </Badge>
            </TooltipTrigger>
            <TooltipContent>Valamelyik csapatnak 3-nál kevesebb lejátszott meccse van, a modell itt csak durva becslés.</TooltipContent>
          </Tooltip>
        )}
      </div>
      {side.form.length > 0 && (
        <span className="flex gap-1.5 font-mono text-xs text-muted-foreground tabular-nums" aria-label={`Utolsó ${side.form.length} meccs pontkülönbsége`}>
          {side.form.map((m, k) => (
            <span key={k} className={m > 0 ? "text-foreground" : undefined}>
              {m > 0 ? `+${m}` : m < 0 ? `−${-m}` : "0"}
            </span>
          ))}
        </span>
      )}
      {phoneFigure && <span className="text-xs text-muted-foreground tabular-nums sm:hidden">{phoneFigure}</span>}
    </div>
  );
}

const Odds = ({ value }: { value: number | null }) =>
  value === null ? <span className="text-xs text-muted-foreground">nincs Tippmix ár</span> : <span className="text-base font-semibold tabular-nums">{formatOdds(value)}</span>;

function ModelCells({ side, ready, evThreshold }: { side: SideView; ready: boolean; evThreshold: number }) {
  const ev = side.ev;
  return (
    <>
      <TableCell className="hidden text-right tabular-nums sm:table-cell">{ready ? formatPct(side.modelProb) : "–"}</TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums md:table-cell">{ready ? formatOdds(side.modelFairOdds) : "–"}</TableCell>
      <TableCell className="text-right">
        <Odds value={side.tippmixOdds} />
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {ev === null ? (
          "–"
        ) : ev >= evThreshold ? (
          <Badge className="bg-emerald-700 text-white tabular-nums dark:bg-emerald-400 dark:text-emerald-950">{formatPct(ev)}</Badge>
        ) : (
          <span className={ev > 0 ? undefined : "text-muted-foreground"}>{formatPct(ev)}</span>
        )}
      </TableCell>
      <TableCell className="hidden text-right tabular-nums md:table-cell">{side.kellyStake > 0 ? formatHuf(side.kellyStake) : "–"}</TableCell>
    </>
  );
}

function TippmixCells({ side, margin }: { side: SideView; margin: number | null | undefined }) {
  return (
    <>
      <TableCell className="text-right">
        <Odds value={side.tippmixOdds} />
      </TableCell>
      <TableCell className="hidden text-right tabular-nums sm:table-cell">{side.tippmixFairProb === null ? "–" : formatPct(side.tippmixFairProb)}</TableCell>
      <TableCell className="hidden text-right text-muted-foreground tabular-nums md:table-cell">
        {side.tippmixFairOdds === null ? "–" : formatOdds(side.tippmixFairOdds)}
      </TableCell>
      {margin !== undefined && (
        <TableCell rowSpan={2} className="text-right align-middle font-medium tabular-nums">
          {margin === null ? "–" : formatPct(margin)}
        </TableCell>
      )}
    </>
  );
}
