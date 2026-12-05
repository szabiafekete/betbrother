"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSettingsForm } from "@/app/(app)/beallitasok/actions";
import type { Settings } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { toSettingsForm, type SettingsForm } from "@/lib/settings-form";
import styles from "./SettingsForm.module.css";

type Field = { key: Exclude<keyof Settings, "devigMethod">; label: string; unit: string; help: string; guide: string };

const GROUPS: { title: string; fields: Field[] }[] = [
  {
    title: "Bankroll és tét",
    fields: [
      { key: "bankroll", label: "Bankroll", unit: "Ft", help: "A fogadásra szánt teljes összeg.", guide: "kelly" },
      { key: "flatStakePct", label: "Fix tét", unit: "%", help: "A bankroll ennyi százaléka megy egy fogadásra. Javaslat: 0,5–2.", guide: "flat" },
      { key: "kellyFraction", label: "Kelly-hányad", unit: "", help: "A teljes Kelly tét ekkora része. Javaslat: 0,1–0,25.", guide: "kelly" },
      { key: "maxStakePct", label: "Tétplafon", unit: "%", help: "Egy fogadás legfeljebb a bankroll ennyi százaléka.", guide: "kelly" },
    ],
  },
  {
    title: "Value",
    fields: [{ key: "evThreshold", label: "Value-küszöb", unit: "%", help: "Ettől a value-tól kap zöld jelölést egy tipp. Javaslat: 3–5.", guide: "value" }],
  },
  {
    title: "Modell",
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
  const [message, setMessage] = useState<string | null>(null);
  const [saving, start] = useTransition();

  const set = (key: keyof Settings, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMessage(null);
  };

  const submit = () =>
    start(async () => {
      const r = await saveSettingsForm(form);
      if (r.ok) {
        setErrors({});
        setMessage("Elmentve. A Mai meccsek oldal már ezekkel számol.");
        router.refresh();
      } else {
        setErrors(r.errors);
        setMessage("Nem mentettem. Javítsd a jelölt mezőket.");
      }
    });

  const reset = () => {
    setForm(toSettingsForm(DEFAULT_SETTINGS));
    setErrors({});
    setMessage("Az alapértékek visszakerültek a mezőkbe. A mentéssel lépnek életbe.");
  };

  return (
    <form className={styles.form} onSubmit={(e) => (e.preventDefault(), submit())} noValidate>
      {GROUPS.map((g) => (
        <fieldset key={g.title} className={styles.group}>
          <legend>{g.title}</legend>
          {g.fields.map((f) => (
            <div key={f.key} className={styles.field}>
              <label htmlFor={f.key}>{f.label}</label>
              <div className={styles.inputWrap}>
                <input
                  id={f.key}
                  inputMode="decimal"
                  value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  aria-invalid={!!errors[f.key]}
                  aria-describedby={`${f.key}-help${errors[f.key] ? ` ${f.key}-error` : ""}`}
                />
                {f.unit && <span className={styles.unit}>{f.unit}</span>}
              </div>
              <p id={`${f.key}-help`} className={styles.help}>
                {f.help} <Link href={`/strategiak#${f.guide}`}>Bővebben</Link>
              </p>
              {errors[f.key] && (
                <p id={`${f.key}-error`} className={styles.error}>
                  {errors[f.key]}
                </p>
              )}
            </div>
          ))}
          {g.title === "Value" && (
            <div className={styles.field}>
              <label htmlFor="devigMethod">Árrés levonása</label>
              <select id="devigMethod" value={form.devigMethod} onChange={(e) => set("devigMethod", e.target.value)}>
                <option value="proportional">Arányos</option>
                <option value="power">Hatvány</option>
              </select>
              <p className={styles.help}>
                A Tippmix fair szorzóihoz. Javaslat: arányos. <Link href="/strategiak#margin">Bővebben</Link>
              </p>
              {errors.devigMethod && <p className={styles.error}>{errors.devigMethod}</p>}
            </div>
          )}
        </fieldset>
      ))}

      <div className={styles.actions}>
        <button type="submit" className={styles.save} disabled={saving}>
          {saving ? "Mentés…" : "Mentés"}
        </button>
        <button type="button" className={styles.reset} onClick={reset} disabled={saving}>
          Alapértékek visszaállítása
        </button>
        <p role="status" className={styles.message}>
          {message ?? errors.form}
        </p>
      </div>
    </form>
  );
}
