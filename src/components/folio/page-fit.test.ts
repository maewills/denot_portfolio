import { describe, expect, it } from "vitest";

import { fitHeight } from "./page-fit";

describe("fitHeight", () => {
  it("needs nothing while every page's words fit", () => {
    expect(fitHeight([])).toBe(0);
    expect(fitHeight([{ page: 648, box: 560, words: 560 }, { page: 648, box: 560, words: 400 }])).toBe(0);
  });

  it("grows the book by what the fullest page runs over, rounded up", () => {
    expect(fitHeight([{ page: 648, box: 560, words: 604.2 }])).toBe(693);
  });

  it("takes the most any page needs, so the book keeps one height as it turns", () => {
    expect(
      fitHeight([
        { page: 648, box: 560, words: 590 },
        { page: 648, box: 560, words: 780 },
        { page: 648, box: 560, words: 500 },
      ]),
    ).toBe(868);
  });

  it("passes over pages not laid out, and a fraction of a pixel", () => {
    expect(fitHeight([{ page: 0, box: 0, words: 300 }, { page: 648, box: 560, words: 560.4 }])).toBe(0);
  });
});
