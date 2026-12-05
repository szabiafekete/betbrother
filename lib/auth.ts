import { createHash, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "bb_session";
export const SESSION_DAYS = 30;
const MIN_SECRET_LENGTH = 32;

const key = (secret: string) => {
  if (secret.length < MIN_SECRET_LENGTH) throw new Error(`SESSION_SECRET must be at least ${MIN_SECRET_LENGTH} characters`);
  return new TextEncoder().encode(secret);
};

/** Signed HS256 session token, valid for SESSION_DAYS from `now`. */
export async function createSession(secret: string, now: Date = new Date()): Promise<string> {
  const iat = Math.floor(now.getTime() / 1000);
  return new SignJWT({ sub: "owner" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(iat)
    .setExpirationTime(iat + SESSION_DAYS * 24 * 60 * 60)
    .sign(key(secret));
}

export async function verifySession(token: string, secret: string, now: Date = new Date()): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, key(secret), { algorithms: ["HS256"], currentDate: now });
    return true;
  } catch {
    return false;
  }
}

/** Constant-time comparison. An empty configured password never matches. */
export function checkPassword(input: string, expected: string): boolean {
  if (!expected) return false;
  const digest = (s: string) => createHash("sha256").update(s, "utf8").digest();
  return timingSafeEqual(digest(input), digest(expected));
}

/** Paths reachable without a session. The cron route checks CRON_SECRET itself. */
export function isPublicPath(pathname: string): boolean {
  return pathname === "/login" || pathname.startsWith("/api/cron/");
}

/** Vercel cron sends `Authorization: Bearer <CRON_SECRET>`. */
export function isCronAuthorized(header: string | null, secret: string): boolean {
  if (!secret || !header) return false;
  return checkPassword(header, `Bearer ${secret}`);
}

/** Only same-site paths: rejects "//host", "/\host" and absolute URLs. */
export function safeNext(value: unknown): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : "/";
}
