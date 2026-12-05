"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { saveSettingsForm } from "@/app/(app)/beallitasok/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEFAULT_SETTINGS, type Settings } from "@/lib/settings";
import { toSettingsForm, type SettingsForm } from "@/lib/settings-form";

type Field = { key: Exclude<keyof Settings, "devigMethod">; label: string; unit: string; help: string; guide: string };

const GROUPS: { title: string; description: string; fields: Field[] }[] = [
  {
    title: "Bankroll és tét",
    description: "Ezekből számolja a Mai meccsek oldal a javasolt tétet.",
    fields: [
      { key: "bankroll", label: "Kezdő bankroll", unit: "Ft", help: "A fogadásra szánt összeg induláskor. A tétek ehhez adják hozzá az eddigi profitot.", guide: "kelly" },
      { key: "flatStakePct", label: "Fix tét", unit: "%", help: "A bankroll ennyi százaléka megy egy fogadásra. Javaslat: 0,5–2.", guide: "flat" },
      { key: "kellyFraction", label: "Kelly-hányad", unit: "", help: "A teljes Kelly tét ekkora része. Javaslat: 0,1–0,25.", guide: "kelly" },
      { key: "maxStakePct", label: "Tétplafon", unit: "%", help: "Egy fogadás legfeljebb a bankroll ennyi százaléka.", guide: "kelly" },
    ],
  },
  {
    title: "Value",
    description: "Mikor kap egy tipp value jelölést.",
    fields: [{ key: "evThreshold", label: "Value-küszöb", unit: "%", help: "Ettől a value-tól kap jelölést egy tipp. Javaslat: 3–5.", guide: "value" }],
  },
  {
    title: "Modell",
    description: "A saját értékelő modell paraméterei.",
    fields: [
      { key: "homePoints", label: "Hazai pálya", unit: "pont", help: "Ennyi pontot ér a hazai pálya. Javaslat: 1,5–2,5.", guide: "model" },
      { key: "b2bPoints", label: "Back-to-back", unit: "pont", help: "Ennyivel változik a várható eredmény, ha a csapat előző nap is játszott. Javaslat: −1 és −3 között.", guide: "rest" },
      { key: "ratingShrink", label: "Visszahúzás", unit: "meccs", help: "Ennyi átlagos meccsel hígítja a modell a csapatok értékét. Javaslat: szezon elején 8–10, később 5.", guide: "model" },
      { key: "spreadSigma", label: "Pontkülönbség szórása", unit: "pont", help: "A győzelmi és hendikep-esélyhez. Javaslat: 11–13.", guide: "handicap" },
      { key: "totalsSigma", label: "Összpontszám szórása", unit: "pont", help: "Az összpontszám-esélyhez. Javaslat: 17–20.", guide: "totals" },
    ],
  },
];

export function SettingsFormView({ initial }: { initial: SettingsForm }) {
  const router = useRouter();
  const [form, setForm] = useState<SettingsForm>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, start] = useTransition();
  const set = (key: keyof Settings, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = () =>
    start(async () => {
      const r = await saveSettingsForm(form);
      if (r.ok) {
        setErrors({});
        toast.success("Elmentve. A Mai meccsek oldal már ezekkel számol.");
        router.refresh();
      } else {
        setErrors(r.errors);
        toast.error(r.errors.form ?? "Nem mentettem. Javítsd a jelölt mezőket.");
      }
    });

  const reset = () => {
    setForm(toSettingsForm(DEFAULT_SETTINGS));
    setErrors({});
    toast.info("Az alapértékek visszakerültek a mezőkbe. A mentéssel lépnek életbe.");
  };

  return (
    <form className="mx-auto flex w-full max-w-3xl flex-col gap-4" onSubmit={(e) => (e.preventDefault(), submit())} noValidate>
      {GROUPS.map((g) => (
        <Card key={g.title}>
          <CardHeader>
            <CardTitle>{g.title}</CardTitle>
            <CardDescription>{g.description}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            {g.fields.map((f) => (
              <div key={f.key} className="grid content-start gap-2">
                <Label htmlFor={f.key}>{f.label}</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id={f.key}
                    inputMode="decimal"
                    className="max-w-40 tabular-nums"
                    value={form[f.key]}
                    onChange={(e) => set(f.key, e.target.value)}
                    aria-invalid={!!errors[f.key]}
                    aria-describedby={`${f.key}-help${errors[f.key] ? ` ${f.key}-error` : ""}`}
                  />
                  {f.unit && <span className="text-sm text-muted-foreground">{f.unit}</span>}
                </div>
                {errors[f.key] && (
                  <p id={`${f.key}-error`} className="text-sm text-destructive">
                    {errors[f.key]}
                  </p>
                )}
                <p id={`${f.key}-help`} className="text-sm text-muted-foreground">
                  {f.help}{" "}
                  <Link href={`/strategiak#${f.guide}`} className="underline underline-offset-4">
                    Bővebben
                  </Link>
                </p>
              </div>
            ))}
            {g.title === "Value" && (
              <div className="grid content-start gap-2">
                <Label htmlFor="devigMethod">Árrés levonása</Label>
                <Select value={form.devigMethod} onValueChange={(v) => set("devigMethod", v)}>
                  <SelectTrigger id="devigMethod" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="proportional">Arányos</SelectItem>
                    <SelectItem value="power">Hatvány</SelectItem>
                  </SelectContent>
                </Select>
                {errors.devigMethod && <p className="text-sm text-destructive">{errors.devigMethod}</p>}
                <p className="text-sm text-muted-foreground">
                  A Tippmix fair szorzóihoz. Javaslat: arányos.{" "}
                  <Link href="/strategiak#margin" className="underline underline-offset-4">
                    Bővebben
                  </Link>
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving}>
          {saving ? "Mentés…" : "Mentés"}
        </Button>
        <Button type="button" variant="outline" onClick={reset} disabled={saving}>
          Alapértékek visszaállítása
        </Button>
      </div>
    </form>
  );
}
