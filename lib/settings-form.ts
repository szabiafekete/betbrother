import type { Settings } from "./settings";

/** Form text for each setting; percentages are shown as percent ("3" for 0.03). */
export type SettingsForm = Record<keyof Settings, string>;

const PERCENT: (keyof Settings)[] = ["evThreshold", "maxStakePct", "flatStakePct"];

const show = (n: number) => String(Math.round(n * 1e6) / 1e6).replace(".", ",").replace("-", "−");

export function toSettingsForm(s: Settings): SettingsForm {
  const out = {} as SettingsForm;
  for (const key of Object.keys(s) as (keyof Settings)[]) {
    const v = s[key];
    out[key] = typeof v === "number" ? show(PERCENT.includes(key) ? v * 100 : v) : v;
  }
  return out;
}

/** Parse typed values ("4,5", "150 000", "−1,5"); anything unreadable becomes NaN for the validator to reject. */
function readNumber(text: string): number {
  const t = text.trim().replace(/[\s ]/g, "").replace("−", "-").replace(",", ".");
  return /^[+-]?\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

export function fromSettingsForm(form: Partial<SettingsForm>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, text] of Object.entries(form) as [keyof Settings, string][]) {
    if (key === "devigMethod") {
      out[key] = text;
      continue;
    }
    const n = readNumber(typeof text === "string" ? text : "");
    out[key] = PERCENT.includes(key) ? n / 100 : n;
  }
  return out;
}
