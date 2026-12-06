/**
 * The link-in-bio page's landscape: five layers of the home page's opening
 * scene, back to front, and the season's pieces drifting through it
 * (docs/links.md). It is decoration only, hidden from assistive technology.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SCENE_LAYERS, layerSrc } from "@/lib/bio-scene/parallax";
import { BioScene, DRIFT } from "./BioScene";

const draw = () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<BioScene />);
  return host.querySelector<HTMLElement>("[data-bio-scene]")!;
};

describe("BioScene", () => {
  it("is decoration, hidden from screen readers", () => {
    const scene = draw();
    expect(scene.getAttribute("aria-hidden")).toBe("true");
    expect(scene.querySelectorAll("a, button, img[alt]:not([alt=''])")).toHaveLength(0);
  });

  it("stacks the five layers back to front, each with its depth and its picture", () => {
    const layers = [...draw().querySelectorAll<HTMLElement>(".bio-scene-frame > .bio-layer")];
    expect(layers.map((layer) => layer.dataset.layer)).toEqual(SCENE_LAYERS.map((layer) => layer.name));
    layers.forEach((layer, i) => {
      expect(Number(layer.style.getPropertyValue("--depth"))).toBe(SCENE_LAYERS[i].depth);
      const art = layer.querySelector<HTMLElement>(":scope > .bio-layer-pose > .bio-layer-art");
      expect(art?.style.backgroundImage).toContain(layerSrc(SCENE_LAYERS[i].name));
    });
  });

  it("puts the low sun in the sky, behind everything", () => {
    const scene = draw();
    expect(scene.querySelectorAll(".bio-sun")).toHaveLength(1);
    expect(scene.querySelector('[data-layer="back"] .bio-sun')).not.toBeNull();
  });

  it("lets the season's pieces drift over the picture, under the vignette", () => {
    const scene = draw();
    const pieces = [...scene.querySelectorAll<HTMLElement>(".bio-drift > .bio-drift-piece")];
    expect(pieces).toHaveLength(DRIFT.length);
    pieces.forEach((piece, i) => {
      expect(piece.style.getPropertyValue("--x")).toBe(`${DRIFT[i].x}%`);
      expect(piece.style.getPropertyValue("--fall")).toBe(`${DRIFT[i].fall}s`);
      expect(piece.classList.contains("bio-drift-near")).toBe(DRIFT[i].near);
      expect(piece.querySelector("b")).not.toBeNull();
    });
    const children = [...scene.children].map((child) => child.className);
    expect(children).toEqual(["bio-scene-frame", "bio-drift", "bio-vignette"]);
  });
});

describe("DRIFT", () => {
  it("is the same every time the page is drawn, so the server and the browser agree", async () => {
    vi.resetModules();
    const fresh = await import("./BioScene");
    expect(fresh.DRIFT).toEqual(DRIFT);
    expect(renderToStaticMarkup(<fresh.BioScene />)).toBe(renderToStaticMarkup(<BioScene />));
  });

  it("starts every piece on the screen, spread across it", () => {
    for (const piece of DRIFT) {
      expect(piece.x).toBeGreaterThanOrEqual(0);
      expect(piece.x).toBeLessThanOrEqual(95);
    }
    const left = DRIFT.filter((piece) => piece.x < 50).length;
    expect(left).toBeGreaterThan(1);
    expect(DRIFT.length - left).toBeGreaterThan(1);
  });

  it("makes near pieces larger and quicker than far ones", () => {
    const near = DRIFT.filter((piece) => piece.near);
    const far = DRIFT.filter((piece) => !piece.near);
    expect(near.length).toBeGreaterThan(0);
    expect(Math.min(...near.map((piece) => piece.size))).toBeGreaterThan(Math.max(...far.map((piece) => piece.size)));
    expect(Math.max(...near.map((piece) => piece.fall))).toBeLessThan(Math.min(...far.map((piece) => piece.fall)));
  });

  it("staggers the pieces so they never fall together, and sways them both ways", () => {
    const delays = DRIFT.map((piece) => piece.delay);
    expect([...delays].sort((a, b) => a - b)).toEqual(delays);
    expect(new Set(delays).size).toBe(DRIFT.length);
    expect(DRIFT.some((piece) => piece.sway > 0)).toBe(true);
    expect(DRIFT.some((piece) => piece.sway < 0)).toBe(true);
  });
});
