"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { checkPassword, createSession, SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth";

export type LoginState = { error: string | null };

/** Only same-site paths, never "//host" or absolute URLs. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const expected = process.env.APP_PASSWORD ?? "";
  const secret = process.env.SESSION_SECRET ?? "";
  if (!expected || secret.length < 32) {
    return { error: "A szerver nincs beállítva: hiányzik az APP_PASSWORD vagy a SESSION_SECRET." };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !checkPassword(password, expected)) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "Hibás jelszó." };
  }

  (await cookies()).set(SESSION_COOKIE, await createSession(secret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  redirect(safeNext(formData.get("next")));
}
