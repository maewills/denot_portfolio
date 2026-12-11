/** The opening's moon: up at once, then it sets, then it is gone from the page. */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ src, alt, preload, fetchPriority }: { src: string; alt: string; preload?: boolean; fetchPriority?: "high" }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} data-preload={preload ? "" : undefined} fetchPriority={fetchPriority} />
  ),
}));

import { MoonMinimal } from "./MoonMinimal";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const moon = () => host.querySelector<HTMLElement>(".hero-moon");

beforeEach(() => {
  vi.useFakeTimers();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root.render(<MoonMinimal alt="The moon" />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("MoonMinimal", () => {
  it("is up at once, named by the words it is given", () => {
    expect(moon()!.style.opacity).toBe("0.85");
    const img = moon()!.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("/scenes/moon.webp");
    expect(img.getAttribute("alt")).toBe("The moon");
  });

  it("is asked for first: preloaded, at high priority (a phone's largest paint)", () => {
    const img = moon()!.querySelector("img")!;
    expect(img.hasAttribute("data-preload")).toBe(true);
    expect(img.getAttribute("fetchpriority")).toBe("high");
  });

  it("starts to set after a second and a half, and is gone once it has", () => {
    act(() => vi.advanceTimersByTime(1499));
    expect(moon()!.style.opacity).toBe("0.85");
    act(() => vi.advanceTimersByTime(1));
    expect(moon()!.style.opacity).toBe("0");
    expect(moon()!.style.transition).toContain("opacity 2s");
    act(() => vi.advanceTimersByTime(2099));
    expect(moon()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(moon()).toBeNull();
    expect(host.innerHTML).toBe("");
  });
});
