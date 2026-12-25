import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { openingArt } from "./openingArt";

const logo = readFileSync("scripts/logo.svg", "utf8");
const shapes = (svg: string): string[] =>
  svg.match(/<(path|circle|ellipse) [^>]*>/g) ?? [];

describe("openingArt", () => {
  const art = openingArt(logo);

  it("draws exactly the logo, plus the wallet edge Yuki hides behind", () => {
    const edge = shapes(art).filter((shape) => !shapes(logo).includes(shape));
    expect(edge).toHaveLength(1);
    expect(shapes(art).filter((shape) => shape !== edge[0])).toEqual(
      shapes(logo),
    );
  });

  it("closes every group it opens", () => {
    expect(art.match(/<g[ >]/g)).toHaveLength(art.match(/<\/g>/g)!.length);
  });

  it("names every moving part", () => {
    const count = (name: string) => art.split(`class="${name}"`).length - 1;
    for (const part of [
      "rise",
      "idle",
      "ear-l",
      "ear-r",
      "wallet",
      "paw-l",
      "paw-r",
    ])
      expect(count(part), part).toBe(1);
    expect(count("blink")).toBe(2);
    expect(count("gaze")).toBe(2);
  });

  it("uses ids that cannot clash with the app's own drawings", () => {
    const ids = [...art.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]!);
    const used = [...art.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1]!);
    expect(ids.every((id) => id.startsWith("opening-"))).toBe(true);
    expect([...used].sort()).toEqual([...ids].sort());
  });

  it("can be drawn twice on one page, with another edge and view", () => {
    const peek = openingArt(logo, { id: "peek", edge: 331, view: "1 2 3 4" });
    expect(peek).toContain('viewBox="1 2 3 4"');
    expect(peek).toContain("V331H");
    expect(peek).not.toContain("opening-");
    expect(shapes(peek)).toHaveLength(shapes(art).length);
  });

  it("says so when the logo changes in a way it cannot animate", () => {
    expect(() => openingArt("<svg></svg>")).toThrow(/logo/i);
  });
});
