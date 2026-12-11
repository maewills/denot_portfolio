/**
 * Autumn's leaves: as many as asked, each falling its waves and then gone,
 * the container marked once the last has fallen. Reduced motion lets none
 * fall, and leaving the page takes every leaf away.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WAVES } from "@/lib/season/scene/drift";

type Vars = Record<string, unknown> & { onComplete?: () => void };
/** Every tween asked of GSAP, and every element whose tweens were killed. */
const g = vi.hoisted(() => ({ tos: [] as { el: Element; vars: Vars }[], killed: [] as Element[], reduced: false }));
vi.mock("@/lib/gsap", () => ({
  gsap: {
    to: (el: Element, vars: Vars) => g.tos.push({ el, vars }),
    set: () => {},
    killTweensOf: (el: Element) => g.killed.push(el),
  },
}));
vi.mock("@/lib/browser/reduced-motion", () => ({ prefersReducedMotion: () => g.reduced }));

import { FallingLeaves } from "./FallingLeaves";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const container = () => host.querySelector<HTMLElement>("[data-falling-leaves]")!;
const leaves = () => [...container().querySelectorAll("img")];
/** The leaf's latest fall: the tween that moves it down. */
const fallOf = (el: Element) => g.tos.filter((t) => t.el === el && "y" in t.vars).at(-1)!;
/** The leaf's last tween: its fade, once it has made its last fall. */
const lastOf = (el: Element) => g.tos.filter((t) => t.el === el).at(-1)!;

beforeEach(() => {
  g.tos = [];
  g.killed = [];
  g.reduced = false;
  window.innerWidth = 1024;
  window.innerHeight = 800;
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("FallingLeaves", () => {
  it("lets as many leaves fall as asked, using every picture, none taller than asked", () => {
    act(() => root.render(<FallingLeaves count={28} minSize={20} maxSize={60} />));
    expect(leaves()).toHaveLength(28);
    const srcs = leaves().map((l) => l.getAttribute("src"));
    expect(new Set(srcs).size).toBe(14);
    for (let n = 1; n <= 14; n++) expect(srcs.filter((s) => s === `/seasons/autumn/leaf-${n}.webp`), `leaf ${n}`).toHaveLength(2);
    for (const leaf of leaves()) {
      const size = parseInt(leaf.style.width, 10);
      expect(size).toBeGreaterThanOrEqual(20);
      expect(size).toBeLessThanOrEqual(60);
      expect(leaf.alt).toBe("");
    }
  });

  it("starts the leaves over five seconds, each falling past the foot onto the pile", () => {
    act(() => root.render(<FallingLeaves count={4} isFixed />));
    const falls = leaves().map(fallOf);
    expect(falls.map((f) => f.vars.delay)).toEqual([0, 1.25, 2.5, 3.75]);
    for (const f of falls) expect(f.vars.y).toBe(800 + 120);
    act(() => root.unmount());
    window.innerWidth = 400;
    root = createRoot(host);
    act(() => root.render(<FallingLeaves count={1} isFixed />));
    expect(fallOf(leaves()[0]).vars.y).toBe(800 + 160);
  });

  it("drops each leaf its waves, then fades it and takes it away; the drift is over once all are gone", () => {
    act(() => root.render(<FallingLeaves count={2} />));
    const [a, b] = leaves();
    for (let wave = 1; wave < WAVES; wave++) act(() => fallOf(a).vars.onComplete!());
    // its last fall: it fades at the bottom
    act(() => fallOf(a).vars.onComplete!());
    expect(lastOf(a).vars.opacity).toBe(0);
    expect(a.isConnected).toBe(true);
    act(() => lastOf(a).vars.onComplete!());
    expect(a.isConnected).toBe(false);
    expect(container().dataset.drift).toBeUndefined();
    for (let wave = 1; wave <= WAVES; wave++) act(() => fallOf(b).vars.onComplete!());
    act(() => lastOf(b).vars.onComplete!());
    expect(leaves()).toHaveLength(0);
    expect(container().dataset.drift).toBe("over");
  });

  it("falls again from the top after its first wave, at once", () => {
    act(() => root.render(<FallingLeaves count={2} />));
    const leaf = leaves()[1];
    const first = fallOf(leaf);
    expect(first.vars.delay).toBe(2.5);
    act(() => first.vars.onComplete!());
    expect(fallOf(leaf)).not.toBe(first);
    expect(fallOf(leaf).vars.delay).toBe(0);
  });

  it("lets no leaves fall for a visitor who asks for less motion", () => {
    g.reduced = true;
    act(() => root.render(<FallingLeaves />));
    expect(leaves()).toHaveLength(0);
    expect(g.tos).toHaveLength(0);
  });

  it("takes every leaf away, and its tweens, when it goes", () => {
    act(() => root.render(<FallingLeaves count={3} />));
    const all = leaves();
    const box = container();
    g.killed = [];
    act(() => root.unmount());
    expect(all.every((l) => !l.isConnected)).toBe(true);
    expect(new Set(g.killed)).toEqual(new Set(all));
    expect(box.dataset.drift).toBeUndefined();
    root = createRoot(host);
  });

  it("covers its box, or the screen when fixed, taking no clicks", () => {
    act(() => root.render(<FallingLeaves count={0} zIndex={7} />));
    expect(container().style.position).toBe("absolute");
    expect(container().style.zIndex).toBe("7");
    expect(container().style.pointerEvents).toBe("none");
    expect(container().getAttribute("aria-hidden")).toBe("true");
    act(() => root.render(<FallingLeaves count={0} isFixed />));
    expect(container().style.position).toBe("fixed");
  });
});
