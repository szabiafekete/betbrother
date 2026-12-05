"use server";

import { requireSession } from "@/lib/auth-server";
import { getDb } from "@/db/client";
import { saveSettings, validateSettings } from "@/lib/settings";
import { fromSettingsForm, type SettingsForm } from "@/lib/settings-form";

export type SaveResult = { ok: true } | { ok: false; errors: Record<string, string> };

export async function saveSettingsForm(form: Partial<SettingsForm>): Promise<SaveResult> {
  await requireSession();
  const checked = validateSettings(fromSettingsForm(form));
  if (!checked.ok) return checked;
  try {
    await saveSettings(await getDb(), checked.value);
    return { ok: true };
  } catch (err) {
    console.error("saving settings failed", err);
    return { ok: false, errors: { form: "A beállításokat nem sikerült menteni. Próbáld újra." } };
  }
}
