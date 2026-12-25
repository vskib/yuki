import { describe, expect, it } from "vitest";
import {
  MAX_CENTAVOS,
  centavosToInput,
  formatMoney,
  parseMoney,
} from "./money";

const value = (s: string) => {
  const r = parseMoney(s);
  return r.ok ? r.value : null;
};

describe("parseMoney", () => {
  it.each([
    ["0", 0],
    ["1", 100],
    ["12.5", 1250],
    ["12.05", 1205],
    ["12.", 1200],
    [".5", 50],
    ["1,234.56", 123456],
    ["1,234,567", 123456700],
    ["₱50", 5000],
    [" ₱ 50.25 ", 5025],
    ["007", 700],
  ])("reads %j as %i centavos", (input, expected) =>
    expect(value(input)).toBe(expected),
  );

  it.each([
    ["0.29", 29],
    ["1.15", 115],
    ["4.35", 435],
    ["19.99", 1999],
    ["1.005", null],
    ["8.2", 820],
  ])("does not pick up floating-point error in %j", (input, expected) =>
    expect(value(input)).toBe(expected),
  );

  it.each([
    "",
    " ",
    ".",
    "₱",
    "-5",
    "+5",
    "1e3",
    "0x10",
    "abc",
    "1.234",
    "1..2",
    "1,23",
    "1234,567",
    ",100",
    "1 000",
    "NaN",
    "Infinity",
    "٣",
  ])("rejects %j", (input) => expect(value(input)).toBeNull());

  it("accepts the maximum and rejects one centavo more", () => {
    expect(value("10,000,000")).toBe(MAX_CENTAVOS);
    expect(value("10,000,000.01")).toBeNull();
    expect(value("9".repeat(400))).toBeNull();
  });
});

describe("formatMoney", () => {
  it.each([
    [0, "₱0.00"],
    [5, "₱0.05"],
    [123456, "₱1,234.56"],
    [100000000, "₱1,000,000.00"],
    [-5025, "-₱50.25"],
  ])("formats %i as %s", (n, s) => expect(formatMoney(n)).toBe(s));
  it("never prints negative zero", () => expect(formatMoney(-0)).toBe("₱0.00"));
});

it("puts an amount back in an input unchanged", () => {
  for (const n of [0, 5, 100, 1250, 123456, MAX_CENTAVOS])
    expect(value(centavosToInput(n))).toBe(n);
  expect(centavosToInput(1200)).toBe("12");
  expect(centavosToInput(1250)).toBe("12.50");
});
