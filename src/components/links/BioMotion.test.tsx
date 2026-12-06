/**
 * What moves the link-in-bio page once it has loaded (docs/links.md): the
 * landscape follows a mouse or an Android phone's tilt, the layers rise with
 * the scroll where CSS cannot tie them to it, a button leans towards a mouse
 * over it, and a press drops a ring of ink. With reduced motion, none of it.
 * jsdom draws nothing, so these read the styles the component writes.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SCENE_LAYERS } from "@/lib/bio-scene/parallax";
import { BioMotion } from "./BioMotion";
import { BioScene } from "./BioScene";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Media = { reduced: boolean; coarse: boolean; fine: boolean };
let media: Media;
let frames: Map<number, FrameRequestCallback>;
let clock: number;
let nextFrame: number;
let cssScroll: boolean;
let container: HTMLDivElement;
let root: Root | undefined;

beforeEach(() => {
  media = { reduced: false, coarse: false, fine: true };
  frames = new Map();
  clock = 1000;
  nextFrame = 1;
  cssScroll = true;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches:
      (query === "(prefers-reduced-motion: reduce)" && media.reduced) ||
      (query === "(pointer: coarse)" && media.coarse) ||
      (query === "(hover: hover) and (pointer: fine)" && media.fine),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.stubGlobal("CSS", { supports: (query: string) => query.includes("animation-timeline") && cssScroll });
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  container.remove();
  delete (window.DeviceOrientationEvent as { requestPermission?: unknown }).requestPermission;
  delete (document.documentElement as { scrollHeight?: number }).scrollHeight;
  delete (window as { scrollY?: number }).scrollY;
});

/** Run the animation frames for `ms` of time, a 60th of a second at a time. */
const run = (ms = 4000) => {
  for (let t = 0; t < ms && frames.size; t += 1000 / 60) {
    clock += 1000 / 60;
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) callback(clock);
  }
};

const mount = () => {
  act(() => {
    root = createRoot(container);
    root.render(
      <main className="bio">
        <BioScene />
        <ul className="bio-links">
          <li>
            <a className="bio-link" href="#field-notes">
              <span className="bio-link-label">Field Notes</span>
            </a>
          </li>
        </ul>
        <ul className="bio-social">
          <li>
            <a href="https://example.com/denot">Profile</a>
          </li>
        </ul>
        <BioMotion />
      </main>,
    );
  });
  run();
};

const scene = () => container.querySelector<HTMLElement>("[data-bio-scene]")!;
const art = (name: string) => container.querySelector<HTMLElement>(`[data-layer="${name}"] .bio-layer-art`)!;
const outer = (name: string) => container.querySelector<HTMLElement>(`[data-layer="${name}"]`)!;
const shiftOf = (name: string) => {
  const match = art(name).style.transform.match(/translate3d\((-?[\d.]+)px, (-?[\d.]+)px/);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 };
};
const point = (type: string, init: PointerEventInit, target: EventTarget = window) =>
  act(() => {
    target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", ...init }));
  });
const link = () => container.querySelector<HTMLElement>(".bio-link")!;

describe("BioMotion", () => {
  it("marks the scene as moving once it has loaded", () => {
    mount();
    expect(scene().dataset.motion).toBe("on");
  });

  it("does nothing at all with reduced motion", () => {
    media.reduced = true;
    mount();
    expect(scene().dataset.motion).toBeUndefined();
    point("pointermove", { clientX: 0, clientY: 0 });
    run();
    for (const { name } of SCENE_LAYERS) expect(art(name).style.transform).toBe("");
    point("pointerdown", { clientX: 10, clientY: 10 }, link());
    expect(container.querySelector(".bio-ripple")).toBeNull();
  });

  it("moves the landscape against the mouse, the near layers furthest", () => {
    mount();
    point("pointermove", { clientX: 0, clientY: 0 });
    run();
    const back = shiftOf("back");
    const left = shiftOf("left");
    expect(back.x).toBeGreaterThan(0);
    expect(back.y).toBeGreaterThan(0);
    expect(left.x).toBeGreaterThan(back.x);
    expect(left.y).toBeGreaterThan(back.y);
  });

  it("eases towards the mouse rather than jumping, then stops asking for frames", () => {
    mount();
    point("pointermove", { clientX: 0, clientY: 0 });
    run(1000 / 60);
    const first = shiftOf("left").x;
    run();
    const settled = shiftOf("left").x;
    expect(first).toBeGreaterThan(0);
    expect(first).toBeLessThan(settled / 4);
    expect(frames.size).toBe(0);
  });

  it("recentres when the mouse leaves the window", () => {
    mount();
    point("pointermove", { clientX: 0, clientY: 0 });
    run();
    act(() => {
      document.dispatchEvent(new MouseEvent("mouseout", { relatedTarget: null }));
    });
    run();
    expect(shiftOf("left")).toEqual({ x: 0, y: 0 });
  });

  it("leaves the landscape to a finger, which scrolls the page instead", () => {
    mount();
    point("pointermove", { clientX: 0, clientY: 0, pointerType: "touch" });
    run();
    expect(shiftOf("left")).toEqual({ x: 0, y: 0 });
  });

  it("lifts the layers with the scroll only where CSS cannot", () => {
    mount();
    expect(outer("left").style.transform).toBe("");

    act(() => root?.unmount());
    root = undefined;
    cssScroll = false;
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 2000 });
    Object.defineProperty(window, "scrollY", { configurable: true, value: 2000 - window.innerHeight });
    mount();
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
    run();
    const lift = (name: string) => Number(outer(name).style.transform.match(/translate3d\(0(?:px)?, (-?[\d.]+)px/)?.[1]);
    expect(lift("left")).toBeLessThan(lift("back"));
    expect(lift("back")).toBeLessThan(0);
    expect(outer("left").style.transform).toMatch(/scale\(1\.045/);
  });

  it("follows an Android phone's tilt from however it was first held", () => {
    media = { reduced: false, coarse: true, fine: false };
    mount();
    const tilt = (beta: number, gamma: number) =>
      act(() => {
        window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta, gamma }));
      });
    tilt(40, 0);
    run();
    expect(shiftOf("left")).toEqual({ x: 0, y: 0 });
    tilt(40, 20);
    run(300);
    expect(shiftOf("left").x).toBeLessThan(0);
  });

  it("never asks an iPhone for its tilt", () => {
    media = { reduced: false, coarse: true, fine: false };
    const ask = vi.fn();
    (window.DeviceOrientationEvent as { requestPermission?: unknown }).requestPermission = ask;
    mount();
    act(() => {
      window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: 40, gamma: 0 }));
      window.dispatchEvent(Object.assign(new Event("deviceorientation"), { beta: 40, gamma: 20 }));
    });
    run();
    expect(ask).not.toHaveBeenCalled();
    expect(shiftOf("left")).toEqual({ x: 0, y: 0 });
  });

  it("leans a button towards the mouse and lights it where the mouse is", () => {
    mount();
    vi.spyOn(link(), "getBoundingClientRect").mockReturnValue(new DOMRect(100, 200, 300, 60));
    point("pointermove", { clientX: 400, clientY: 230 }, link());
    expect(link().style.getPropertyValue("--tilt")).toBe("5deg");
    expect(link().style.getPropertyValue("--ay")).toBe("1");
    expect(link().style.getPropertyValue("--mx")).toBe("100%");
    expect(link().style.getPropertyValue("--my")).toBe("50%");
    point("pointerleave", {}, link());
    expect(link().style.getPropertyValue("--tilt")).toBe("0deg");
  });

  it("does not lean a button for a finger or on a touch screen", () => {
    mount();
    vi.spyOn(link(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 300, 60));
    point("pointermove", { clientX: 300, clientY: 30, pointerType: "touch" }, link());
    expect(link().style.getPropertyValue("--tilt")).toBe("");

    act(() => root?.unmount());
    root = undefined;
    media = { reduced: false, coarse: true, fine: false };
    mount();
    point("pointermove", { clientX: 300, clientY: 30 }, link());
    expect(link().style.getPropertyValue("--tilt")).toBe("");
  });

  it("drops a ring of ink where a button is pressed, and clears it away", () => {
    mount();
    vi.spyOn(link(), "getBoundingClientRect").mockReturnValue(new DOMRect(100, 200, 300, 60));
    point("pointerdown", { clientX: 130, clientY: 220, pointerType: "touch" }, link().querySelector("span")!);
    const ring = link().querySelector<HTMLElement>(".bio-ripple")!;
    expect(ring).not.toBeNull();
    expect(ring.getAttribute("aria-hidden")).toBe("true");
    expect(ring.style.width).toBe("660px");
    expect(ring.style.left).toBe(`${30 - 330}px`);
    expect(ring.style.top).toBe(`${20 - 330}px`);
    act(() => {
      ring.dispatchEvent(new Event("animationend"));
    });
    expect(link().querySelector(".bio-ripple")).toBeNull();
  });

  it("rings a social icon too, but not for a right click", () => {
    mount();
    const icon = container.querySelector<HTMLElement>(".bio-social a")!;
    point("pointerdown", { clientX: 5, clientY: 5, button: 2 }, icon);
    expect(icon.querySelector(".bio-ripple")).toBeNull();
    point("pointerdown", { clientX: 5, clientY: 5, button: 0 }, icon);
    expect(icon.querySelector(".bio-ripple")).not.toBeNull();
  });

  it("clears its rings even when the animation never ends", () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      mount();
      point("pointerdown", { clientX: 5, clientY: 5 }, link());
      expect(link().querySelector(".bio-ripple")).not.toBeNull();
      act(() => {
        vi.advanceTimersByTime(1200);
      });
      expect(link().querySelector(".bio-ripple")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops listening when it unmounts while the scene stays", () => {
    const host = document.createElement("div");
    document.body.append(host);
    let motion: Root | undefined;
    act(() => {
      createRoot(host).render(
        <main>
          <BioScene />
        </main>,
      );
    });
    const sceneHere = host.querySelector<HTMLElement>("[data-bio-scene]")!;
    const motionHost = document.createElement("div");
    host.querySelector("main")!.append(motionHost);
    act(() => {
      motion = createRoot(motionHost);
      motion.render(<BioMotion />);
    });
    expect(sceneHere.dataset.motion).toBe("on");
    act(() => motion?.unmount());
    expect(sceneHere.dataset.motion).toBeUndefined();
    point("pointermove", { clientX: 0, clientY: 0 });
    run();
    expect(frames.size).toBe(0);
    const still = host.querySelector<HTMLElement>('[data-layer="left"] .bio-layer-art')!.style.transform;
    expect(still).toBe("");
    host.remove();
  });
});
