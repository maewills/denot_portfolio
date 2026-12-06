import { describe, expect, it } from "vitest";

import { roman } from "./roman";

describe("roman", () => {
  it("numbers plates in roman numerals", () => {
    expect([1, 2, 3, 4, 5, 9, 14].map(roman)).toEqual(["I", "II", "III", "IV", "V", "IX", "XIV"]);
  });
});
