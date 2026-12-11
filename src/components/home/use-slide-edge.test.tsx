/**
 * The Experience Design slider's edge: it opens at 70%, and the mouse,
 * a finger, a trackpad's swipe and the keyboard each move it as they should,
 * held as a share of the width and kept within the slider.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** GSAP as the hook uses it: a glide lands at once, and what was asked is kept. */
const g = vi.hoisted(() => ({ fromTo: [] as unknown[][], glides: 0, reduced: false, track: vi.fn() }));
vi.mock("@/lib/gsap", () => ({
  gsap: {
    set: (el: HTMLElement, vars: { x: number }) => (el.dataset.x = String(vars.x)),
    killTweensOf: () => {},
    fromTo: (...args: unknown[]) => g.fromTo.push(args),
    to: (target: { at: number }, vars: { at: number; onUpdate: () => void }) => {
      g.glides += 1;
      target.at = vars.at;
      vars.onUpdate();
    },
  },
}));
vi.mock("@/lib/analytics", () => ({ EVENTS: { sliderDragged: "slider_dragged" }, track: (...args: unknown[]) => g.track(...args) }));
vi.mock("@/lib/browser/reduced-motion", () => ({ prefersReducedMotion: () => g.reduced }));

import { useSlideEdge } from "./use-slide-edge";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WIDTH = 1000;
const LEFT = 100;

function Slider() {
  const { wrapRef, afterRef, draggerRef, areaRef, dragging } = useSlideEdge();
  return (
    <div ref={wrapRef} data-wrap="" data-dragging={String(dragging)}>
      <div ref={afterRef} data-after="" />
      <div ref={draggerRef} data-dragger="" />
      <div ref={areaRef} data-area="" />
    </div>
  );
}

let root: Root;
let host: HTMLDivElement;
const el = (name: string) => host.querySelector<HTMLElement>(`[data-${name}]`)!;
const at = () => Number(el("area").getAttribute("aria-valuenow"));
const dragging = () => el("wrap").dataset.dragging === "true";

/** A pointer event, with what jsdom's may lack. */
function pointer(type: string, init: { pointerType: string; clientX: number; pointerId?: number; button?: number }) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: init.clientX, button: init.button ?? 0 });
  Object.defineProperties(event, { pointerType: { value: init.pointerType }, pointerId: { value: init.pointerId ?? 1 } });
  act(() => {
    el("area").dispatchEvent(event);
  });
  return event;
}
const key = (name: string) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
  act(() => {
    el("area").dispatchEvent(event);
  });
  return event;
};
const wheel = (deltaX: number, deltaY: number) => {
  const event = new WheelEvent("wheel", { deltaX, deltaY, bubbles: true, cancelable: true });
  act(() => {
    el("area").dispatchEvent(event);
  });
  return event;
};

beforeEach(() => {
  g.fromTo = [];
  g.glides = 0;
  g.reduced = false;
  g.track = vi.fn();
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: LEFT, width: WIDTH } as DOMRect);
  HTMLElement.prototype.setPointerCapture = vi.fn();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root.render(<Slider />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("useSlideEdge", () => {
  it("opens at 70%, the page clipped to the edge and the sign travelling in to it", () => {
    expect(at()).toBe(70);
    expect(el("after").style.clipPath).toBe("inset(0px 300px 0px 0px)");
    expect(el("dragger").dataset.x).toBe(String(700 - 150));
    expect(g.fromTo).toHaveLength(1);
    expect(g.fromTo[0][2]).toMatchObject({ x: 700 - 150 });
  });

  it("with reduced motion, rests at 70% with no travel, and moves without gliding", () => {
    act(() => root.unmount());
    g.fromTo = [];
    g.reduced = true;
    root = createRoot(host);
    act(() => root.render(<Slider />));
    expect(at()).toBe(70);
    expect(g.fromTo).toHaveLength(0);
    key("End");
    expect(at()).toBe(100);
    expect(g.glides).toBe(0);
  });

  it("steps with the arrow keys and pages, and goes to either end, all within the slider", () => {
    expect(key("ArrowRight").defaultPrevented).toBe(true);
    expect(at()).toBe(75);
    key("ArrowDown");
    key("ArrowLeft");
    expect(at()).toBe(65);
    key("PageUp");
    expect(at()).toBe(85);
    key("PageUp");
    expect(at()).toBe(100);
    key("Home");
    expect(at()).toBe(0);
    key("PageDown");
    expect(at()).toBe(0);
    expect(el("after").style.clipPath).toBe("inset(0px 1000px 0px 0px)");
  });

  it("leaves any other key alone", () => {
    expect(key("Tab").defaultPrevented).toBe(false);
    expect(key("a").defaultPrevented).toBe(false);
    expect(at()).toBe(70);
  });

  it("brings the edge to a mouse pressed on it, and follows it while held", () => {
    const down = pointer("pointerdown", { pointerType: "mouse", clientX: LEFT + 200 });
    expect(down.defaultPrevented).toBe(true);
    expect(at()).toBe(20);
    expect(dragging()).toBe(true);
    expect(g.track).toHaveBeenCalledWith("slider_dragged", { input: "mouse" });
    pointer("pointermove", { pointerType: "mouse", clientX: LEFT + 450 });
    expect(at()).toBe(45);
    pointer("pointermove", { pointerType: "mouse", clientX: LEFT + 2000 });
    expect(at()).toBe(100);
    pointer("pointerup", { pointerType: "mouse", clientX: LEFT + 2000 });
    expect(dragging()).toBe(false);
    pointer("pointermove", { pointerType: "mouse", clientX: LEFT });
    expect(at()).toBe(100);
    expect(g.track).toHaveBeenCalledTimes(1);
  });

  it("ignores a mouse's other buttons", () => {
    pointer("pointerdown", { pointerType: "mouse", clientX: LEFT, button: 2 });
    expect(at()).toBe(70);
    expect(dragging()).toBe(false);
    expect(g.track).not.toHaveBeenCalled();
  });

  it("moves with a finger from wherever it lands, a little faster than the finger, once it has really moved", () => {
    pointer("pointerdown", { pointerType: "touch", clientX: LEFT + 100 });
    expect(at()).toBe(70);
    pointer("pointermove", { pointerType: "touch", clientX: LEFT + 105 });
    expect(at()).toBe(70);
    expect(dragging()).toBe(false);
    pointer("pointermove", { pointerType: "touch", clientX: LEFT + 180 });
    expect(at()).toBe(80);
    expect(dragging()).toBe(true);
    expect(g.track).toHaveBeenCalledWith("slider_dragged", { input: "touch" });
    pointer("pointerup", { pointerType: "touch", clientX: LEFT + 180 });
    expect(dragging()).toBe(false);
    expect(g.track).toHaveBeenCalledTimes(1);
  });

  it("sends the edge where a finger taps", () => {
    pointer("pointerdown", { pointerType: "touch", clientX: LEFT + 300 });
    pointer("pointerup", { pointerType: "touch", clientX: LEFT + 300 });
    expect(at()).toBe(30);
    expect(g.track).toHaveBeenCalledWith("slider_dragged", { input: "touch" });
  });

  it("lets the browser have a finger it takes over to scroll", () => {
    pointer("pointerdown", { pointerType: "touch", clientX: LEFT + 100 });
    pointer("pointermove", { pointerType: "touch", clientX: LEFT + 180 });
    pointer("pointercancel", { pointerType: "touch", clientX: LEFT + 180 });
    expect(dragging()).toBe(false);
    pointer("pointermove", { pointerType: "touch", clientX: LEFT + 600 });
    expect(at()).toBe(80);
  });

  it("follows only the pointer that took hold of it", () => {
    pointer("pointerdown", { pointerType: "touch", clientX: LEFT + 100, pointerId: 1 });
    pointer("pointermove", { pointerType: "touch", clientX: LEFT + 600, pointerId: 2 });
    pointer("pointerup", { pointerType: "touch", clientX: LEFT + 600, pointerId: 2 });
    expect(at()).toBe(70);
  });

  it("moves with a trackpad's sideways swipe, and leaves an up-and-down scroll to the page", () => {
    expect(wheel(100, 10).defaultPrevented).toBe(true);
    expect(at()).toBe(60);
    expect(wheel(10, 100).defaultPrevented).toBe(false);
    expect(at()).toBe(60);
  });

  it("says where the edge is in the words it is given, wherever it moves, and the number alone without them", () => {
    const said = () => el("area").getAttribute("aria-valuetext");
    // without words: the percent
    expect(said()).toBe("70");
    key("End");
    expect(said()).toBe("100");

    act(() => root.unmount());
    function Worded() {
      const { wrapRef, afterRef, draggerRef, areaRef } = useSlideEdge((page) => `${page} of ${100 - page}`);
      return (
        <div ref={wrapRef} data-wrap="">
          <div ref={afterRef} data-after="" />
          <div ref={draggerRef} data-dragger="" />
          <div ref={areaRef} data-area="" />
        </div>
      );
    }
    root = createRoot(host);
    act(() => root.render(<Worded />));
    expect(said()).toBe("70 of 30");
    key("ArrowLeft");
    expect(said()).toBe("65 of 35");
    pointer("pointerdown", { pointerType: "mouse", clientX: LEFT + 420 });
    expect(said()).toBe("42 of 58");
    key("Home");
    expect(said()).toBe("0 of 100");
  });

  it("stops listening when it goes", () => {
    const area = el("area");
    act(() => root.unmount());
    const event = new KeyboardEvent("keydown", { key: "End", cancelable: true });
    area.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    root = createRoot(host);
  });
});
