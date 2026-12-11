/**
 * Smooth scrolling starts on GSAP's clock and, once gone, leaves nothing on
 * it: the clock is shared by every animation on the site.
 */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

const lenis = vi.hoisted(() => ({
  made: [] as { raf: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn>; options: Record<string, unknown> }[],
}));
vi.mock("lenis", () => ({
  default: class {
    raf = vi.fn();
    destroy = vi.fn();
    on = vi.fn();
    options: Record<string, unknown>;
    constructor(options: Record<string, unknown>) {
      this.options = options;
      lenis.made.push(this);
    }
  },
}));
const ticker = vi.hoisted(() => ({ add: vi.fn(), remove: vi.fn(), lagSmoothing: vi.fn() }));
const update = vi.hoisted(() => vi.fn());
vi.mock("@/lib/gsap", () => ({ gsap: { ticker }, ScrollTrigger: { update } }));
const setSmoothScroll = vi.hoisted(() => vi.fn());
vi.mock("@/lib/motion/page-hold", () => ({ setSmoothScroll }));

import { SmoothScroll } from "./SmoothScroll";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const pointer = (coarse: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: coarse && query === "(pointer: coarse)" }));

function mount() {
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  act(() => root.render(<SmoothScroll>page</SmoothScroll>));
  return () => act(() => root.unmount());
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  lenis.made.length = 0;
});

describe("SmoothScroll", () => {
  it("drives Lenis from GSAP's clock, and takes it off the clock when it goes", () => {
    pointer(false);
    const unmount = mount();
    expect(lenis.made).toHaveLength(1);
    const tick = ticker.add.mock.calls[0][0] as (time: number) => void;
    tick(2);
    expect(lenis.made[0].raf).toHaveBeenCalledWith(2000);
    expect(ticker.lagSmoothing).toHaveBeenCalledWith(0);
    expect(setSmoothScroll).toHaveBeenLastCalledWith(lenis.made[0]);

    unmount();
    expect(ticker.remove).toHaveBeenCalledWith(tick);
    expect(ticker.lagSmoothing).toHaveBeenLastCalledWith(500, 33);
    expect(setSmoothScroll).toHaveBeenLastCalledWith(null);
    expect(lenis.made[0].destroy).toHaveBeenCalled();
  });

  it("stops the glide when a link is clicked, so a link to a part of the page lands on the first click", () => {
    pointer(false);
    const unmount = mount();
    expect(lenis.made[0].options).toMatchObject({ stopInertiaOnNavigate: true });
    // Lenis's own anchor handling stays off: it would smooth-scroll from the
    // glide's place after the browser had already jumped
    expect(lenis.made[0].options.anchors).toBeFalsy();
    unmount();
  });

  it("mounted twice, leaves one tick on the clock, never one for a destroyed Lenis", () => {
    pointer(false);
    mount()();
    mount();
    const added = ticker.add.mock.calls.map((c) => c[0]);
    const removed = ticker.remove.mock.calls.map((c) => c[0]);
    expect(added.filter((fn) => !removed.includes(fn))).toHaveLength(1);
  });

  it("on a touch screen, keeps native scrolling and only tells ScrollTrigger of it", () => {
    pointer(true);
    const unmount = mount();
    expect(lenis.made).toHaveLength(0);
    window.dispatchEvent(new Event("scroll"));
    expect(update).toHaveBeenCalledTimes(1);
    unmount();
    window.dispatchEvent(new Event("scroll"));
    expect(update).toHaveBeenCalledTimes(1);
    expect(ticker.add).not.toHaveBeenCalled();
  });
});
