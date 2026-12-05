"use client";

import { ReceiptTextIcon, XIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { createBet } from "@/app/(app)/actions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatHuf, formatOdds, formatPct, parseOdds } from "@/lib/format";
import { accumulator } from "@/lib/math/odds";
import { flatStake, kellyStake } from "@/lib/math/stake";
import type { Settings } from "@/lib/settings";
import { defaultStrategy, STRATEGY_LABELS, type SlipLeg, type StrategyKey } from "../slip";
import { TeamLogo } from "../team-logo";

function suggestedStake(legs: SlipLeg[], s: Settings): number {
  const flat = flatStake(s.bankroll, s.flatStakePct);
  if (legs.length !== 1) return flat;
  const [leg] = legs;
  const odds = parseOdds(leg.odds);
  if (odds === null || leg.modelProb === null) return flat;
  const kelly = kellyStake(leg.modelProb, odds, s.bankroll, s.kellyFraction, s.maxStakePct);
  return kelly > 0 ? kelly : flat;
}

export function BetSlip({ legs, settings, onChange, onSaved }: { legs: SlipLeg[]; settings: Settings; onChange: (legs: SlipLeg[]) => void; onSaved: () => void }) {
  const id = useId();
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [stakeOverride, setStake] = useState<string | null>(null);
  const [strategyOverride, setStrategy] = useState<StrategyKey | null>(null);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, startSaving] = useTransition();

  const stake = stakeOverride ?? String(suggestedStake(legs, settings));
  const strategy = strategyOverride ?? defaultStrategy(legs);
  const parsed = legs.map((l) => ({ leg: l, odds: parseOdds(l.odds) }));
  const allOdds = parsed.every((p) => p.odds !== null);
  const allProbs = legs.every((l) => l.modelProb !== null);
  const combined = allOdds && legs.length ? accumulator(parsed.map((p) => ({ d: p.odds as number, p: p.leg.modelProb ?? 0 }))) : null;
  const ev = combined && allProbs ? combined.ev : null;
  const kind = legs.length === 1 ? "Egyes" : `${legs.length}-es kötés`;

  const setOdds = (key: string, odds: string) => onChange(legs.map((l) => (l.key === key ? { ...l, odds } : l)));
  const remove = (key: string) => {
    const next = legs.filter((l) => l.key !== key);
    onChange(next);
    if (next.length === 0) setOpen(false);
  };

  const submit = () =>
    startSaving(async () => {
      const result = await createBet({
        stake,
        strategy,
        note,
        legs: legs.map((l) => ({ eventId: l.eventId, market: l.market, selection: l.selection, point: l.point, odds: l.odds, modelProb: l.modelProb })),
      });
      if (result.ok) {
        toast.success(`Rögzítve: ${kind.toLowerCase()}, ${formatHuf(Number(stake.replace(/\s/g, "")))} × ${combined ? formatOdds(combined.odds) : ""}.`);
        setOpen(false);
        setErrors({});
        setStake(null);
        setStrategy(null);
        setNote("");
        onSaved();
      } else {
        setErrors(result.errors);
      }
    });

  if (legs.length === 0) return null;

  return (
    <>
      <Button size="lg" className="fixed right-4 bottom-4 z-40 shadow-lg md:right-6 md:bottom-6" onClick={() => setOpen(true)}>
        <ReceiptTextIcon />
        Szelvény ({legs.length})
        {combined && <span className="tabular-nums opacity-80">· {formatOdds(combined.odds)}</span>}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={isMobile ? "bottom" : "right"} className={isMobile ? "max-h-[85dvh]" : "sm:max-w-md"}>
          <SheetHeader>
            <SheetTitle>Szelvény</SheetTitle>
            <SheetDescription>
              {kind}. A fogadást a Tippmixen teszed meg, ez csak a naplóba menti.
            </SheetDescription>
          </SheetHeader>
          <form id={`${id}-form`} className="grid gap-4 overflow-y-auto px-4" onSubmit={(e) => (e.preventDefault(), submit())}>
            <ul className="grid gap-3">
              {legs.map((l, i) => (
                <li key={l.key} className="grid grid-cols-[auto_1fr_5.5rem_auto] items-center gap-2">
                  {l.market === "totals" ? <span className="size-6" aria-hidden="true" /> : <TeamLogo team={l.selection} size={24} />}
                  <div className="min-w-0">
                    <p className="truncate font-medium">{l.label}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {l.game}
                      {l.modelProb !== null && ` · modell ${formatPct(l.modelProb)}`}
                    </p>
                  </div>
                  <Input
                    aria-label={`${l.label} szorzója`}
                    inputMode="decimal"
                    className="text-right font-semibold tabular-nums"
                    value={l.odds}
                    onChange={(e) => setOdds(l.key, e.target.value)}
                    aria-invalid={parseOdds(l.odds) === null || !!errors[`legs.${i}.odds`] || !!errors[`legs.${i}`]}
                  />
                  <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => remove(l.key)} aria-label={`${l.label} törlése a szelvényről`}>
                    <XIcon />
                  </Button>
                </li>
              ))}
            </ul>
            {!allOdds && <p className="text-sm text-destructive">Európai szorzót adj meg, például 1,85.</p>}
            <Separator />
            <dl className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Eredő szorzó</dt>
                <dd className="text-lg font-semibold tabular-nums">{combined ? formatOdds(combined.odds) : "–"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Modell esély</dt>
                <dd className="text-lg font-semibold tabular-nums">{combined && allProbs ? formatPct(combined.p) : "–"}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Value</dt>
                <dd className="text-lg font-semibold tabular-nums">
                  {ev === null ? "–" : ev >= settings.evThreshold ? <Badge className="bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950">{formatPct(ev)}</Badge> : formatPct(ev)}
                </dd>
              </div>
            </dl>
            {legs.length > 1 && ev !== null && ev < 0 && (
              <Alert>
                <AlertDescription>A kötés value-ja negatív, mert a Tippmix árrése minden meccsel tovább szorzódik.</AlertDescription>
              </Alert>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor={`${id}-stake`}>Tét (Ft)</Label>
                <Input id={`${id}-stake`} inputMode="numeric" className="tabular-nums" value={stake} onChange={(e) => setStake(e.target.value)} aria-invalid={!!errors.stake} aria-describedby={errors.stake ? `${id}-stake-error` : undefined} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor={`${id}-strategy`}>Stratégia</Label>
                <Select value={strategy} onValueChange={(v) => setStrategy(v as StrategyKey)}>
                  <SelectTrigger id={`${id}-strategy`} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STRATEGY_LABELS).map(([k, label]) => (
                      <SelectItem key={k} value={k}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {errors.stake && (
              <p id={`${id}-stake-error`} className="text-sm text-destructive">
                {errors.stake}
              </p>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor={`${id}-note`}>Megjegyzés (nem kötelező)</Label>
              <Input id={`${id}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </div>
            {(errors.legs || errors.form) && <p className="text-sm text-destructive">{errors.legs ?? errors.form}</p>}
          </form>
          <SheetFooter>
            <Button type="submit" form={`${id}-form`} size="lg" disabled={saving || !allOdds}>
              {saving ? "Mentés…" : "Fogadás rögzítése"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
