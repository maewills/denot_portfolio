import { describe, expect, it } from "vitest";

import { clamp } from "./clamp";

describe("clamp", () => {
  it("keeps a number between two others", () => {
    expect(clamp(5, -1, 1)).toBe(1);
    expect(clamp(-5, -1, 1)).toBe(-1);
    expect(clamp(0.5, -1, 1)).toBe(0.5);
  });

  it("holds between 0 and 1 unless told otherwise", () => {
    expect(clamp(1.4)).toBe(1);
    expect(clamp(-0.2)).toBe(0);
    expect(clamp(0.3)).toBe(0.3);
  });
});
