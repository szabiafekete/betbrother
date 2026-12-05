"use client";

import { MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { removeBet, settleBetByHand } from "@/app/(app)/fogadasok/actions";
import { STRATEGY_LABELS } from "@/components/slip";
import { TeamLogo } from "@/components/team-logo";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BetStatus } from "@/db/schema";
import { statusLabel } from "@/lib/bets/labels";
import type { BetView } from "@/lib/bets/manage";
import { formatDateTime, formatHuf, formatOdds, formatPct } from "@/lib/format";

const MANUAL: Exclude<BetStatus, "pending">[] = ["won", "lost", "push", "void"];

export function BetList({ bets }: { bets: BetView[] }) {
  const open = bets.filter((b) => b.status === "pending");
  const done = bets.filter((b) => b.status !== "pending");
  if (bets.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
        Még nincs rögzített fogadás. A <Link href="/" className="underline underline-offset-4">Mai meccsek</Link> oldalon a + gombbal teheted szelvényre az első tippet.
      </p>
    );
  }
  return (
    <Tabs defaultValue={open.length ? "open" : "done"} className="gap-4">
      <TabsList>
        <TabsTrigger value="open">Nyitott ({open.length})</TabsTrigger>
        <TabsTrigger value="done">Lezárt ({done.length})</TabsTrigger>
      </TabsList>
      <TabsContent value="open">{open.length ? <BetTable bets={open} /> : <Empty text="Nincs nyitott fogadás." />}</TabsContent>
      <TabsContent value="done">{done.length ? <BetTable bets={done} /> : <Empty text="Még nincs lezárt fogadás." />}</TabsContent>
    </Tabs>
  );
}

const Empty = ({ text }: { text: string }) => <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">{text}</p>;

function BetTable({ bets }: { bets: BetView[] }) {
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead className="hidden md:table-cell">Rögzítve</TableHead>
            <TableHead>Szelvény</TableHead>
            <TableHead className="hidden lg:table-cell">Stratégia</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Tét</TableHead>
            <TableHead className="hidden text-right sm:table-cell">Szorzó</TableHead>
            <TableHead>Állapot</TableHead>
            <TableHead className="text-right">Profit</TableHead>
            <TableHead className="hidden text-right md:table-cell">CLV</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Műveletek</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {bets.map((b) => (
            <BetRow key={b.id} bet={b} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function StatusBadge({ status }: { status: BetStatus }) {
  if (status === "won") return <Badge>{statusLabel(status)}</Badge>;
  if (status === "lost") return <Badge variant="outline" className="border-destructive/40 text-destructive">{statusLabel(status)}</Badge>;
  if (status === "pending") return <Badge variant="secondary">{statusLabel(status)}</Badge>;
  return <Badge variant="outline">{statusLabel(status)}</Badge>;
}

function BetRow({ bet }: { bet: BetView }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const clvs = bet.legs.map((l) => l.clv).filter((c): c is number => c !== null);
  const clv = clvs.length ? clvs.reduce((a, b) => a + b, 0) / clvs.length : null;
  const ages = bet.legs.map((l) => l.closingMinutesBefore).filter((m): m is number => m !== null);

  const settle = (status: BetStatus) =>
    start(async () => {
      const r = await settleBetByHand(bet.id, status);
      if (r.ok) toast.success(status === "pending" ? "Újranyitva." : `Lezárva: ${statusLabel(status).toLowerCase()}.`);
      router.refresh();
    });
  const remove = () =>
    start(async () => {
      await removeBet(bet.id);
      toast.success("Fogadás törölve.");
      setConfirm(false);
      router.refresh();
    });

  return (
    <TableRow>
      <TableCell className="hidden align-top text-muted-foreground tabular-nums md:table-cell">{formatDateTime(bet.createdAt.toISOString())}</TableCell>
      <TableCell className="max-w-0 min-w-32 align-top whitespace-normal sm:min-w-40">
        <ul className="grid gap-1.5">
          {bet.legs.map((l, i) => (
            <li key={i}>
              {l.team && <TeamLogo team={l.team} size={16} className="mr-1.5 inline-block align-[-3px]" />}
              <span className="font-medium">{l.label}</span> <span className="tabular-nums">{formatOdds(l.odds)}</span>
              <span className="block text-xs text-muted-foreground">
                {l.game} · {formatDateTime(l.commenceIso)}
                {bet.legs.length > 1 && l.result !== "pending" && ` · ${statusLabel(l.result).toLowerCase()}`}
              </span>
            </li>
          ))}
        </ul>
        {bet.note && <span className="mt-1 block text-xs text-muted-foreground italic">{bet.note}</span>}
        <span className="mt-1 block text-xs text-muted-foreground lg:hidden">
          <span className="tabular-nums sm:hidden">
            {formatHuf(bet.stake)} × {formatOdds(bet.totalOdds)} ·{" "}
          </span>
          {STRATEGY_LABELS[bet.strategy]}
        </span>
      </TableCell>
      <TableCell className="hidden align-top lg:table-cell">{STRATEGY_LABELS[bet.strategy]}</TableCell>
      <TableCell className="hidden text-right align-top tabular-nums sm:table-cell">{formatHuf(bet.stake)}</TableCell>
      <TableCell className="hidden text-right align-top font-medium tabular-nums sm:table-cell">{formatOdds(bet.totalOdds)}</TableCell>
      <TableCell className="align-top">
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={bet.status} />
          {bet.overdue && <Badge className="bg-amber-400 text-amber-950">lejárt, ellenőrizd</Badge>}
        </div>
      </TableCell>
      <TableCell className="text-right align-top font-medium tabular-nums">
        {bet.profit === null ? "–" : `${bet.profit > 0 ? "+" : bet.profit < 0 ? "−" : ""}${formatHuf(Math.abs(bet.profit))}`}
      </TableCell>
      <TableCell className="hidden text-right align-top tabular-nums md:table-cell">
        {clv === null ? "–" : formatPct(clv)}
        {ages.length > 0 && <span className="block text-xs text-muted-foreground">záró ár {Math.max(...ages)} perccel a kezdés előtt</span>}
      </TableCell>
      <TableCell className="text-right align-top">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" disabled={busy} aria-label="Műveletek">
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuLabel>{bet.status === "pending" ? "Kézi lezárás" : "Eredmény javítása"}</DropdownMenuLabel>
            {MANUAL.filter((s) => s !== bet.status).map((s) => (
              <DropdownMenuItem key={s} onSelect={() => settle(s)}>
                {statusLabel(s)}
              </DropdownMenuItem>
            ))}
            {bet.status !== "pending" && <DropdownMenuItem onSelect={() => settle("pending")}>Újranyitás</DropdownMenuItem>}
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm(true)}>
              Törlés
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Törlöd ezt a fogadást?</AlertDialogTitle>
              <AlertDialogDescription>A fogadás a statisztikából is kikerül. Ezt nem lehet visszavonni.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Mégse</AlertDialogCancel>
              <AlertDialogAction onClick={remove} className="bg-destructive text-white hover:bg-destructive/90">
                Törlés
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  );
}
