import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SettingsFormView } from "@/components/SettingsForm";
import { getDb } from "@/db/client";
import { getSettings } from "@/lib/settings";
import { toSettingsForm } from "@/lib/settings-form";
import styles from "@/components/SettingsForm.module.css";

export const metadata: Metadata = { title: "Beállítások · BetBrother" };

export default function SettingsPage() {
  return (
    <section aria-labelledby="settings-title" className={styles.page}>
      <h1 id="settings-title" className={styles.title}>
        Beállítások
      </h1>
      <Suspense fallback={<p>Beállítások betöltése…</p>}>
        <Loaded />
      </Suspense>
    </section>
  );
}

async function Loaded() {
  await connection();
  return <SettingsFormView initial={toSettingsForm(await getSettings(await getDb()))} />;
}
