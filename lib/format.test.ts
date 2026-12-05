import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatHuf, formatNight, formatOdds, formatPct, formatSigned, formatTime, parseLine, parseOdds, teamNickname } from "./format";

describe("formatOdds", () => {
  it("uses two decimals and a decimal comma", () => expect(formatOdds(1.85)).toBe("1,85"));
  it("pads to two decimals", () => expect(formatOdds(2)).toBe("2,00"));
});

describe("parseOdds", () => {
  it("accepts a decimal comma", () => expect(parseOdds("1,85")).toBe(1.85));
  it("accepts a decimal point", () => expect(parseOdds("1.85")).toBe(1.85));
  it("trims whitespace", () => expect(parseOdds(" 2,1 ")).toBe(2.1));
  it("rejects American-looking integers", () => expect(parseOdds("185")).toBeNull());
  it("rejects odds of 1,00", () => expect(parseOdds("1,00")).toBeNull());
  it("rejects text", () => expect(parseOdds("abc")).toBeNull());
  it("rejects negative numbers", () => expect(parseOdds("-110")).toBeNull());
});

describe("formatPct", () => {
  it("uses one decimal and a decimal comma", () => expect(formatPct(0.034)).toBe("3,4%"));
  it("keeps the sign for negatives", () => expect(formatPct(-0.052)).toBe("−5,2%"));
});

describe("formatHuf", () => {
  it("formats whole forints", () => expect(formatHuf(12500).replace(/\s/g, " ")).toBe("12 500 Ft"));
  it("groups four-digit amounts too, so table columns line up", () => expect(formatHuf(6100).replace(/\s/g, " ")).toBe("6 100 Ft"));
});

describe("formatTime", () => {
  it("shows Budapest local time", () => expect(formatTime("2026-12-06T01:30:00Z")).toBe("02:30"));
});

describe("formatNight", () => {
  it("names the US game day and the Budapest morning after", () => expect(formatNight("2026-12-05")).toBe("december 5–6., szombat éjjel"));
  it("handles a month change", () => expect(formatNight("2026-11-30")).toBe("november 30. – december 1., hétfő éjjel"));
});

describe("formatSigned", () => {
  it("adds a plus sign and decimal comma", () => expect(formatSigned(4.23)).toBe("+4,2"));
  it("uses a real minus sign", () => expect(formatSigned(-3)).toBe("−3,0"));
  it("can drop decimals", () => expect(formatSigned(12, 0)).toBe("+12"));
});

describe("parseLine", () => {
  it.each([
    ["-4,5", -4.5], ["−4,5", -4.5], ["+4.5", 4.5], ["221,5", 221.5], ["7", 7], [" 3,5 ", 3.5],
  ])("parses %s", (input, expected) => expect(parseLine(input)).toBe(expected));
  it.each(["", "abc", "4,55", "--3"])("rejects %s", (input) => expect(parseLine(input)).toBeNull());
});

describe("formatDateTime", () => {
  it("shows a short Budapest date and time", () => expect(formatDateTime("2026-12-05T22:10:00Z")).toBe("dec. 5. 23:10"));
});

describe("formatDate", () => {
  it("shows a short Budapest date", () => expect(formatDate("2026-12-05T22:10:00Z")).toBe("dec. 5."));
});

describe("teamNickname", () => {
  it.each([
    ["Detroit Pistons", "Pistons"],
    ["Los Angeles Lakers", "Lakers"],
    ["Oklahoma City Thunder", "Thunder"],
    ["Portland Trail Blazers", "Trail Blazers"],
    ["Philadelphia 76ers", "76ers"],
    ["Ellenfél", "Ellenfél"],
  ])("%s → %s", (name, short) => expect(teamNickname(name)).toBe(short));
});
