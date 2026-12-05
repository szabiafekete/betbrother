import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { SettingsFormView } from "@/components/settings/settings-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb } from "@/db/client";
import { getSettings } from "@/lib/settings";
import { toSettingsForm } from "@/lib/settings-form";

export const metadata: Metadata = { title: "Beállítások · BetBrother" };

export default function SettingsPage() {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-96 w-full max-w-3xl rounded-xl" />}>
      <Loaded />
    </Suspense>
  );
}

async function Loaded() {
  await connection();
  return <SettingsFormView initial={toSettingsForm(await getSettings(await getDb()))} />;
}
