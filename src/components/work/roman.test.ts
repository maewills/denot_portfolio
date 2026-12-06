import { describe, expect, it } from "vitest";

import { roman } from "./roman";

describe("roman", () => {
  it("numbers plates in roman numerals", () => {
    expect([1, 2, 3, 4, 5, 9, 14].map(roman)).toEqual(["I", "II", "III", "IV", "V", "IX", "XIV"]);
  });

  it("keeps counting past the plates a book usually has", () => {
    expect([19, 20, 40, 49, 50, 90, 99, 400, 1994].map(roman)).toEqual(["XIX", "XX", "XL", "XLIX", "L", "XC", "XCIX", "CD", "MCMXCIV"]);
  });

  it("leaves nought, less and fractions to the whole number below", () => {
    expect([0, -3, 2.7].map(roman)).toEqual(["", "", "II"]);
  });
});
