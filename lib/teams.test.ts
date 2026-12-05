import { describe, expect, it } from "vitest";
import { NBA_TEAMS, teamLogoUrl } from "./teams";

describe("teamLogoUrl", () => {
  it("builds a resized ESPN logo URL", () =>
    expect(teamLogoUrl("Detroit Pistons")).toBe("https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/500/det.png&h=64&w=64"));
  it("uses the dark-background variant on request", () =>
    expect(teamLogoUrl("Brooklyn Nets", "dark")).toBe("https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/500-dark/bkn.png&h=64&w=64"));
  it("knows the irregular codes", () => {
    expect(teamLogoUrl("Utah Jazz")).toContain("/utah.png");
    expect(teamLogoUrl("Golden State Warriors")).toContain("/gs.png");
    expect(teamLogoUrl("New Orleans Pelicans")).toContain("/no.png");
    expect(teamLogoUrl("Washington Wizards")).toContain("/wsh.png");
  });
  it("returns null for an unknown team", () => expect(teamLogoUrl("Ellenfél")).toBeNull());
  it("covers all 30 teams with distinct codes", () => {
    expect(Object.keys(NBA_TEAMS)).toHaveLength(30);
    expect(new Set(Object.values(NBA_TEAMS)).size).toBe(30);
  });
});
