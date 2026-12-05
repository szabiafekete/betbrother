import "server-only";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "./auth";

/** Second line of defence inside server actions; the proxy is the first. */
export async function requireSession(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  if (!(await verifySession(token, process.env.SESSION_SECRET ?? ""))) throw new Error("Unauthorized");
}
