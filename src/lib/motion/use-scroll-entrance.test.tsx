/**
 * The home page's sections rising into view (use-scroll-entrance.ts): one
 * tween, once, as the section is scrolled to, and none at all where the
 * entrance does not play (a touch screen, reduced motion).
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const gsap = vi.hoisted(() => {
  const revert = vi.fn();
  return { revert, fromTo: vi.fn(), context: vi.fn((run: () => void) => (run(), { revert })) };
});
vi.mock("@/lib/gsap", () => ({ gsap }));
const plays = vi.hoisted(() => ({ current: true }));
vi.mock("./entrance", () => ({ entrancePlays: vi.fn(() => plays.current) }));

import { entrancePlays } from "./entrance";
import { useScrollEntrance, type Rise } from "./use-scroll-entrance";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const WHOLE: Rise = { y: 40, duration: 1.2, ease: "power3.out" };
const PIECES: Rise = { y: 30, duration: 1, ease: "power2.out", pieces: ".piece", stagger: 0.2 };

function Section({ rise }: { rise: Rise }) {
  const section = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useScrollEntrance(section, content, rise);
  return (
    <section ref={section} data-entrance="desktop">
      <div ref={content} id="content">
        <p className="piece">One</p>
        <p className="piece">Two</p>
      </div>
    </section>
  );
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  plays.current = true;
  vi.clearAllMocks();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("useScrollEntrance", () => {
  it("raises the content as one, once, as the section comes into view", () => {
    act(() => root.render(<Section rise={WHOLE} />));
    const section = container.querySelector("section");
    expect(entrancePlays).toHaveBeenCalledWith("desktop", section);
    expect(gsap.fromTo).toHaveBeenCalledTimes(1);
    const [target, from, to] = gsap.fromTo.mock.calls[0];
    expect(target).toBe(container.querySelector("#content"));
    expect(from).toEqual({ opacity: 0, y: 40 });
    expect(to).toEqual({ opacity: 1, y: 0, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: section, start: "top 80%", once: true } });
  });

  it("raises its pieces one after another where it is given them", () => {
    act(() => root.render(<Section rise={PIECES} />));
    const [targets, from, to] = gsap.fromTo.mock.calls[0];
    expect([...targets]).toEqual([...container.querySelectorAll(".piece")]);
    expect(from).toEqual({ opacity: 0, y: 30 });
    expect(to).toMatchObject({ duration: 1, ease: "power2.out", stagger: 0.2 });
  });

  it("leaves the pieces as drawn where the entrance does not play", () => {
    plays.current = false;
    act(() => root.render(<Section rise={WHOLE} />));
    expect(gsap.context).not.toHaveBeenCalled();
    expect(gsap.fromTo).not.toHaveBeenCalled();
  });

  it("does not play again on a re-render, and is undone when the section goes", () => {
    act(() => root.render(<Section rise={WHOLE} />));
    act(() => root.render(<Section rise={WHOLE} />));
    expect(gsap.fromTo).toHaveBeenCalledTimes(1);
    expect(gsap.revert).not.toHaveBeenCalled();
    act(() => root.render(null));
    expect(gsap.revert).toHaveBeenCalledTimes(1);
  });
});
