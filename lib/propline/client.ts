export const PROPLINE_BASE_URL = "https://api.prop-line.com";

export type ProplineResult<T> =
  | { ok: true; status: number; body: T; dailyUsed: number | null; dailyRemaining: number | null }
  | { ok: false; status: number | null; error: string; dailyUsed: number | null; dailyRemaining: number | null };

const intHeader = (h: Headers, name: string) => {
  const v = h.get(name);
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
};

/** GET a PropLine path. Never throws: HTTP and network errors come back as `ok: false`. */
export async function proplineGet<T>(
  path: string,
  params: Record<string, string>,
  apiKey: string,
  fetcher: typeof fetch,
): Promise<ProplineResult<T>> {
  const url = `${PROPLINE_BASE_URL}${path}?${new URLSearchParams(params).toString()}`;
  try {
    const res = await fetcher(url, {
      headers: { "X-API-Key": apiKey, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const dailyUsed = intHeader(res.headers, "x-daily-used");
    const dailyRemaining = intHeader(res.headers, "x-daily-remaining");
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: text.slice(0, 500) || res.statusText, dailyUsed, dailyRemaining };
    }
    return { ok: true, status: res.status, body: (await res.json()) as T, dailyUsed, dailyRemaining };
  } catch (err) {
    return { ok: false, status: null, error: err instanceof Error ? err.message : String(err), dailyUsed: null, dailyRemaining: null };
  }
}
