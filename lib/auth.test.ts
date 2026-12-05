import { describe, expect, it } from "vitest";
import { checkPassword, createSession, isCronAuthorized, isPublicPath, safeNext, verifySession } from "./auth";

const SECRET = "a-long-random-secret-for-tests-only-123456";

describe("sessions", () => {
  it("verifies a token it created", async () => {
    expect(await verifySession(await createSession(SECRET), SECRET)).toBe(true);
  });
  it("rejects a token signed with another secret", async () => {
    expect(await verifySession(await createSession("another-secret-of-decent-length-000000"), SECRET)).toBe(false);
  });
  it("rejects an expired token", async () => {
    const issued = new Date("2026-01-01T00:00:00Z");
    const token = await createSession(SECRET, issued);
    expect(await verifySession(token, SECRET, new Date("2026-01-30T23:00:00Z"))).toBe(true);
    expect(await verifySession(token, SECRET, new Date("2026-02-01T00:00:01Z"))).toBe(false);
  });
  it("rejects garbage", async () => {
    expect(await verifySession("not-a-token", SECRET)).toBe(false);
    expect(await verifySession("", SECRET)).toBe(false);
  });
  it("refuses to sign with a short secret", async () => {
    await expect(createSession("short")).rejects.toThrow();
  });
});

describe("checkPassword", () => {
  it("accepts the right password", () => expect(checkPassword("titok-123", "titok-123")).toBe(true));
  it("rejects a wrong password", () => expect(checkPassword("titok-124", "titok-123")).toBe(false));
  it("rejects a prefix", () => expect(checkPassword("titok", "titok-123")).toBe(false));
  it("rejects everything when no password is configured", () => expect(checkPassword("", "")).toBe(false));
  it("handles accented characters", () => expect(checkPassword("őrült-jelszó", "őrült-jelszó")).toBe(true));
});

describe("isPublicPath", () => {
  it.each(["/login", "/api/cron/daily"])("lets %s through", (p) => expect(isPublicPath(p)).toBe(true));
  it.each(["/", "/fogadasok", "/loginx", "/api/bets"])("protects %s", (p) => expect(isPublicPath(p)).toBe(false));
});

describe("isCronAuthorized", () => {
  const secret = "cron-secret-of-reasonable-length-1234";
  it("accepts the bearer secret", () => expect(isCronAuthorized(`Bearer ${secret}`, secret)).toBe(true));
  it("rejects a wrong secret", () => expect(isCronAuthorized("Bearer nope", secret)).toBe(false));
  it("rejects a missing header", () => expect(isCronAuthorized(null, secret)).toBe(false));
  it("rejects everything when no secret is configured", () => expect(isCronAuthorized("Bearer ", "")).toBe(false));
});

describe("safeNext", () => {
  it.each([["/fogadasok", "/fogadasok"], ["/", "/"], ["//evil.com", "/"], ["/\\evil.com", "/"], ["https://evil.com", "/"], ["", "/"], [null, "/"]])(
    "%s → %s",
    (input, expected) => expect(safeNext(input)).toBe(expected),
  );
});
