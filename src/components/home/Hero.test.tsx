import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** What the opening asked of GSAP. */
const g = vi.hoisted(() => ({
  revert: vi.fn(),
  splitRevert: vi.fn(),
  context: vi.fn(),
  to: vi.fn(),
  killAll: vi.fn(),
  plays: true,
}));

vi.mock("@/lib/gsap", () => {
  const timeline = { to: vi.fn() };
  return {
    gsap: {
      context: (run: () => (() => void) | void) => {
        g.context();
        const undo = run();
        return {
          revert: () => {
            g.revert();
            undo?.();
          },
        };
      },
      set: vi.fn(),
      to: g.to,
      timeline: () => timeline,
    },
    ScrollTrigger: { getAll: () => [{ kill: g.killAll }] },
    SplitText: class {
      chars = [];
      revert = g.splitRevert;
    },
  };
});
vi.mock("@/lib/motion/entrance", async (real) => ({
  ...(await real<typeof import("@/lib/motion/entrance")>()),
  entrancePlays: () => g.plays,
}));
vi.mock("./HauntedScene", () => ({ HauntedScene: () => null }));
vi.mock("./MoonMinimal", () => ({ MoonMinimal: () => null }));
vi.mock("@/components/home/TitleFlight", () => ({ TitleFlight: () => null }));
vi.mock("@/components/season/Decorations", () => ({ Decorations: () => null }));

import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { Hero } from "./Hero";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;

/** Hero on the page, its effects run. */
function render(node: React.ReactElement) {
  const container = document.createElement("div");
  document.body.append(container);
  const mounted = createRoot(container);
  root = mounted;
  act(() => mounted.render(node));
  const unmount = () => {
    act(() => mounted.unmount());
    root = undefined;
  };
  return { container, unmount };
}

/** The fonts arrive when the test says so. */
let fontsArrive: () => void;

function setScreen(touch: boolean) {
  window.matchMedia = ((query: string) => ({ matches: touch && query.includes("coarse") })) as typeof window.matchMedia;
}

/** The six pieces the opening brings in, in reading order. */
const pieces = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>("[data-enter]")];

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  g.plays = true;
  setScreen(false);
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { ready: new Promise<void>((resolve) => (fontsArrive = resolve)) },
  });
});

afterEach(() => {
  if (root) act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("the hero's opening", () => {
  it("shows every word at once when no opening plays", () => {
    g.plays = false;
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    expect(pieces(container)).toHaveLength(6);
    for (const el of pieces(container)) expect(el.style.opacity).toBe("1");
    expect(container.querySelector<HTMLElement>(".hero-overlay")?.style.opacity).toBe("0");
    expect(g.context).not.toHaveBeenCalled();
  });

  it("fades the pieces up one after another on a touch screen, without GSAP", () => {
    setScreen(true);
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    const [prehead, , , , , scroll] = pieces(container);
    expect(prehead.style.opacity).toBe("0");
    vi.advanceTimersByTime(2800);
    expect(prehead.style.opacity).toBe("1");
    expect(scroll.style.opacity).toBe("0");
    vi.advanceTimersByTime(1500);
    expect(scroll.style.opacity).toBe("1");
    // once in place, the fade is taken off so the title's flight is not slowed
    vi.advanceTimersByTime(1100);
    expect(prehead.style.transition).toBe("");
    expect(g.context).not.toHaveBeenCalled();
  });

  it("stops a touch opening that is left half way", () => {
    setScreen(true);
    const { container, unmount } = render(<Hero words={DEFAULT_COPY} />);
    const [prehead] = pieces(container);
    unmount();
    vi.advanceTimersByTime(10_000);
    expect(prehead.style.opacity).toBe("0");
  });

  it("waits for the fonts, then plays, and on leaving undoes only its own work", async () => {
    const { unmount } = render(<Hero words={DEFAULT_COPY} />);
    expect(g.context).not.toHaveBeenCalled();
    fontsArrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(g.context).toHaveBeenCalledTimes(1);
    // the landscape and its haze each fade on scroll
    expect(g.to.mock.calls.filter(([, vars]) => vars.scrollTrigger)).toHaveLength(2);
    unmount();
    expect(g.revert).toHaveBeenCalledTimes(1);
    expect(g.splitRevert).toHaveBeenCalledTimes(1);
    expect(g.killAll).not.toHaveBeenCalled();
  });

  it("never starts when the page is left before the fonts arrive", async () => {
    const { unmount } = render(<Hero words={DEFAULT_COPY} />);
    unmount();
    fontsArrive();
    await vi.advanceTimersByTimeAsync(0);
    expect(g.context).not.toHaveBeenCalled();
  });

  it("shows every word if the opening has not finished in time", async () => {
    const { container } = render(<Hero words={DEFAULT_COPY} />);
    await vi.advanceTimersByTimeAsync(8000);
    for (const el of pieces(container)) expect(el.style.opacity).toBe("1");
  });
});

describe("the hero as first drawn", () => {
  it("leaves the line above the title to opacity alone: no inline clip that only script could undo", () => {
    // drawn to markup only, so no effect runs: what a reader sees before script
    document.body.innerHTML = renderToStaticMarkup(<Hero words={DEFAULT_COPY} />);
    const prehead = document.querySelector<HTMLElement>(".hero-prehead");
    expect(prehead?.closest('[data-entrance="motion"]')).not.toBeNull();
    expect(prehead?.getAttribute("data-enter")).toBe("");
    expect(prehead?.getAttribute("style") ?? "").not.toMatch(/clip/i);
  });
});
