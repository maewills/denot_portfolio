// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Handwritten, writingTimes } from "./Handwritten";

const textOf = (html: string) => html.replace(/<[^>]+>/g, "");

describe("Handwritten", () => {
  it("is plainly there before it has mounted: every letter, in order, nothing hidden", () => {
    const html = renderToStaticMarkup(<Handwritten text="M. Williams" className="hand" />);
    expect(textOf(html)).toBe("M. Williams");
    expect(html).toContain('data-write="plain"');
    expect(html).toContain('class="handwritten hand"');
  });

  it("gives each letter its own start, later than the one before, and leaves spaces as spaces", () => {
    const html = renderToStaticMarkup(<Handwritten text="London W" />);
    const starts = [...html.matchAll(/--hw-at:(\d+)ms/g)].map((m) => Number(m[1]));
    expect(starts).toHaveLength(7);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
    expect(new Set(starts).size).toBe(7);
    expect(html).toContain("</span> <span");
  });

  it("writes at a hand's pace, and pauses longer at a space", () => {
    const { starts, total } = writingTimes("ab c");
    expect(starts).toEqual([0, 85, 170, 290]);
    expect(total).toBe(440);
    expect(writingTimes("")).toEqual({ starts: [], total: 0 });
  });

  it("can be held back, for handwriting that follows something else", () => {
    expect(renderToStaticMarkup(<Handwritten text="MW" delay={3200} />)).toContain("--hw-wait:3200ms");
  });
});
