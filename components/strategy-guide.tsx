"use client";

import { useEffect, useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { STRATEGIES } from "@/content/strategiak";

export function StrategyGuide() {
  const [open, setOpen] = useState<string[]>([]);
  // Links from Beállítások point at #id: open that entry and bring it into view.
  useEffect(() => {
    const sync = () => {
      const id = window.location.hash.slice(1);
      if (!STRATEGIES.some((s) => s.id === id)) return;
      setOpen((prev) => (prev.includes(id) ? prev : [...prev, id]));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
    };
    const first = requestAnimationFrame(sync);
    window.addEventListener("hashchange", sync);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  return (
    <Accordion type="multiple" value={open} onValueChange={setOpen} className="rounded-lg border px-4">
      {STRATEGIES.map((s) => (
        <AccordionItem key={s.id} value={s.id} id={s.id} className="scroll-mt-20">
          <AccordionTrigger className="text-base">{s.title}</AccordionTrigger>
          <AccordionContent className="grid gap-4">
            <div className="grid gap-1">
              <h3 className="text-sm font-medium text-muted-foreground">Mit csinál</h3>
              <p className="max-w-prose">{s.whatItDoes}</p>
            </div>
            <div className="grid gap-1">
              <h3 className="text-sm font-medium text-muted-foreground">Mikor használd</h3>
              <p className="max-w-prose">{s.whenToUse}</p>
            </div>
            {s.params.length > 0 && (
              <div className="overflow-hidden rounded-md border">
                <Table className="table-fixed">
                  <colgroup>
                    <col className="w-[28%]" />
                    <col className="w-[22%]" />
                    <col />
                  </colgroup>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Beállítás</TableHead>
                      <TableHead>Alap</TableHead>
                      <TableHead>Javaslat</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {s.params.map((p) => (
                      <TableRow key={p.name}>
                        <TableCell className="align-top font-medium whitespace-normal">{p.name}</TableCell>
                        <TableCell className="align-top whitespace-normal tabular-nums">{p.default}</TableCell>
                        <TableCell className="align-top whitespace-normal text-muted-foreground">{p.suggestion}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
