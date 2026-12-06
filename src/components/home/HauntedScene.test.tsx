/**
 * Touch screens get the canvas in normal blend mode, because mix-blend-mode:
 * screen shows a black overlay on some Samsung displays. The server can't know
 * the pointer, so it draws "screen" and the browser corrects it once hydrated.
 * jsdom has no WebGL, so the scene itself is skipped, as on devices without it,
 * and three.js is never loaded; with WebGL it comes then, and only then.
 */
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const night = vi.hoisted(() => ({ loaded: false, stop: vi.fn(), start: vi.fn(), pointer: vi.fn(), resize: vi.fn() }));
vi.mock("./haunted-night", () => {
  night.loaded = true;
  return { startNight: night.start };
});

import { HauntedScene } from "./HauntedScene";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root | undefined;
let recoverable: unknown[];
let coarse: boolean;
const listeners = new Set<() => void>();

beforeEach(() => {
  coarse = false;
  listeners.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return query === "(pointer: coarse)" && coarse;
    },
    media: query,
    addEventListener: (_type: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_type: string, cb: () => void) => listeners.delete(cb),
  }));
  container = document.createElement("div");
  document.body.append(container);
  recoverable = [];
  vi.spyOn(console, "error");
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  container.remove();
  vi.unstubAllGlobals();
  expect(console.error).not.toHaveBeenCalled();
});

function hydrate() {
  container.innerHTML = renderToString(<HauntedScene />);
  act(() => {
    root = hydrateRoot(container, <HauntedScene />, { onRecoverableError: (e) => recoverable.push(e) });
  });
  return container.querySelector("canvas")!;
}

describe("HauntedScene", () => {
  it("is drawn in screen blend mode on the server, whatever the device", () => {
    coarse = true;
    const html = renderToString(<HauntedScene />);
    expect(html).toContain("mix-blend-mode:screen");
    expect(html).toContain("opacity:0.55");
  });

  it("keeps screen blend mode with a mouse", () => {
    const canvas = hydrate();
    expect(canvas.style.mixBlendMode).toBe("screen");
    expect(canvas.style.opacity).toBe("0.55");
    expect(recoverable).toEqual([]);
  });

  it("switches to normal blend mode on a touch screen, without a mismatch", () => {
    coarse = true;
    const canvas = hydrate();
    expect(canvas.style.mixBlendMode).toBe("normal");
    expect(canvas.style.opacity).toBe("0.35");
    expect(recoverable).toEqual([]);
  });

  it("follows the pointer if it changes", () => {
    const canvas = hydrate();
    coarse = true;
    act(() => listeners.forEach((cb) => cb()));
    expect(canvas.style.mixBlendMode).toBe("normal");
  });

  it("stops listening once removed", () => {
    hydrate();
    expect(listeners.size).toBe(1);
    act(() => root!.unmount());
    root = undefined;
    expect(listeners.size).toBe(0);
  });
});

describe("the night itself", () => {
  /** A browser with WebGL: a canvas will make a context. */
  let context: { mockRestore: () => void } | undefined;
  const withWebGL = () => {
    vi.stubGlobal("WebGLRenderingContext", function WebGLRenderingContext() {});
    context = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((kind: string) => (kind === "webgl" ? {} : null)) as never);
  };

  beforeEach(() => {
    night.loaded = false;
    night.start.mockReset().mockReturnValue({ stop: night.stop, pointer: night.pointer, resize: night.resize });
    night.pointer.mockReset();
    night.resize.mockReset();
    night.stop.mockReset();
  });
  afterEach(() => {
    context?.mockRestore();
    context = undefined;
  });

  // first, before any test here has loaded it
  it("never loads three.js without WebGL, nor sizes the canvas", async () => {
    const canvas = hydrate();
    expect(canvas.style.height).toBe("");
    await act(async () => {});
    expect(night.loaded).toBe(false);
    expect(night.start).not.toHaveBeenCalled();
  });

  it("loads it with WebGL, starts the night on the canvas, and stops it once removed", async () => {
    withWebGL();
    const canvas = hydrate();
    await act(async () => {});
    expect(night.start).toHaveBeenCalledWith(canvas, false);
    window.dispatchEvent(new Event("resize"));
    expect(night.resize).toHaveBeenCalledTimes(1);
    act(() => root!.unmount());
    root = undefined;
    expect(night.stop).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event("resize"));
    expect(night.resize).toHaveBeenCalledTimes(1);
  });

  it("takes the window's size from the first draw, before three.js has come, and keeps it", () => {
    withWebGL();
    const added = vi.spyOn(window, "addEventListener");
    const canvas = hydrate();
    expect([canvas.style.width, canvas.style.height]).toEqual([`${window.innerWidth}px`, `${window.innerHeight}px`]);
    const tall = window.innerHeight;
    Object.defineProperty(window, "innerHeight", { value: tall + 84, configurable: true });
    window.dispatchEvent(new Event("resize"));
    expect(canvas.style.height).toBe(`${tall + 84}px`);
    Object.defineProperty(window, "innerHeight", { value: tall, configurable: true });
    // in the same commit as the title's flight, not after the import
    expect(added.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(["resize", "mousemove"]));
    expect(night.start).not.toHaveBeenCalled();
    added.mockRestore();
  });

  it("does not start a night for a canvas already gone by the time it loads", async () => {
    withWebGL();
    hydrate();
    act(() => root!.unmount());
    root = undefined;
    await act(async () => {});
    expect(night.start).not.toHaveBeenCalled();
  });
});
