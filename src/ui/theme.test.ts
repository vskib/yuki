import { describe, expect, it } from "vitest";
import { isDark, readChoice } from "./theme";

describe("theme", () => {
  it("follows the phone unless light or dark was chosen", () => {
    for (const phoneIsDark of [true, false]) {
      expect(isDark("light", phoneIsDark)).toBe(false);
      expect(isDark("dark", phoneIsDark)).toBe(true);
      expect(isDark("system", phoneIsDark)).toBe(phoneIsDark);
    }
  });
  it("falls back to the phone when nothing usable is stored", () => {
    expect(readChoice("light")).toBe("light");
    expect(readChoice("dark")).toBe("dark");
    for (const bad of [null, "", "system", "Dark", "constructor"])
      expect(readChoice(bad)).toBe("system");
  });
});
