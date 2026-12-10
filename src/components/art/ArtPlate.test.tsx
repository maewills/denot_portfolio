/**
 * The drawn plates for Art chapters with no pictures yet (src/components/art/ArtPlate.tsx):
 * each section's own drawing in a ruled frame, ornament hidden from screen
 * readers.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SECTIONS, type ArtSection } from "@/lib/site/art";
import { ArtPlate } from "./ArtPlate";

const PLATES: ArtSection["plate"][] = ["stage", "route", "chart", "screen", "record", "shop"];

function draw(plate: ArtSection["plate"]) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<ArtPlate plate={plate} />);
  return host.firstElementChild!;
}

describe("ArtPlate", () => {
  it.each(PLATES)("draws the %s plate as ornament a screen reader skips, in its frame", (plate) => {
    const root = draw(plate);
    expect(root.className).toBe("pg-plate");
    expect(root.getAttribute("aria-hidden")).toBe("true");
    const svg = root.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 400 280");
    expect(svg.getAttribute("role")).toBe("presentation");
    expect(svg.getAttribute("focusable")).toBe("false");
    const frame = svg.firstElementChild!;
    expect(frame.tagName.toLowerCase()).toBe("rect");
    expect([frame.getAttribute("x"), frame.getAttribute("width"), frame.getAttribute("height")]).toEqual(["8", "384", "264"]);
    // a drawing, not only the frame
    expect(svg.children.length).toBeGreaterThan(1);
  });

  it("draws a different picture for each section", () => {
    const drawings = PLATES.map((plate) => draw(plate).querySelector("svg")!.innerHTML);
    expect(new Set(drawings).size).toBe(PLATES.length);
  });

  it("draws in the site's inks, not colours of its own", () => {
    for (const plate of PLATES) {
      const html = draw(plate).outerHTML;
      expect(html).not.toMatch(/#[0-9a-f]{3,6}\b/i);
      expect(html).toContain("var(--k-");
    }
  });

  it("draws a plate for every chapter's own", () => {
    for (const { id, plate } of SECTIONS) expect(PLATES, id).toContain(plate);
  });

  it("draws the record's grooves and its sleeve, its label in pumpkin", () => {
    const record = draw("record");
    expect(record.querySelectorAll('circle[fill="none"]').length).toBeGreaterThanOrEqual(4);
    expect(record.querySelector('circle[fill="var(--k-c4520a)"]')).not.toBeNull();
    expect(record.querySelector('rect[fill="var(--k-f4e8cb)"]')).not.toBeNull();
  });

  it("draws each plate's details: the route's footprints, the aerial's tips, the shop's striped awning", () => {
    expect(draw("route").querySelectorAll('ellipse[rx="4"][ry="7"]')).toHaveLength(5);
    expect(draw("screen").querySelectorAll('circle[r="3"]')).toHaveLength(2);
    const awning = [...draw("shop").querySelectorAll('path[d*=" Q"][d$="Z"][stroke="var(--k-c4520a)"]')];
    expect(awning).toHaveLength(8);
    expect(awning.map((p) => p.getAttribute("fill") === "none")).toEqual([false, true, false, true, false, true, false, true]);
  });
});
