import { describe, expect, it } from "vitest";
import { shouldMigrate } from "./migrate";

describe("shouldMigrate", () => {
  it("runs locally", () => expect(shouldMigrate({ DATABASE_URL: "pglite:./x" })).toBe(true));
  it("runs on production deploys", () => expect(shouldMigrate({ DATABASE_URL: "postgres://x", VERCEL_ENV: "production" })).toBe(true));
  it("skips preview deploys", () => expect(shouldMigrate({ DATABASE_URL: "postgres://x", VERCEL_ENV: "preview" })).toBe(false));
  it("skips without a database", () => expect(shouldMigrate({})).toBe(false));
});
