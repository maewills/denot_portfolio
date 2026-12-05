/**
 * Touch screens get the canvas in normal blend mode, because mix-blend-mode:
 * screen shows a black overlay on some Samsung displays. The server can't know
 * the pointer, so it draws "screen" and the browser corrects it once hydrated.
 * jsdom has no WebGL, so the scene itself is skipped, as on devices without it.
 */
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
