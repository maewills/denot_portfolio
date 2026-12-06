/**
 * Field Notes' entrance (src/components/field-notes/Reveal.tsx): where the
 * desktop entrance plays, each `[data-fn-reveal]` rises into place as it
 * scrolls into view, those already on screen in a short stagger; where it
 * does not, nothing is touched. Leaving undoes every tween.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Tween = { el: Element; from: Record<string, unknown>; to: Record<string, unknown> & { scrollTrigger: { trigger: Element } } };
const motion = vi.hoisted(() => ({ plays: true, tweens: [] as Tween[], scopes: [] as unknown[], revert: vi.fn() }));
vi.mock("@/lib/gsap", () => ({
  gsap: {
    context: (fn: () => void, scope: unknown) => {
      motion.scopes.push(scope);
      fn();
      return { revert: motion.revert };
    },
    fromTo: (el: Element, from: Record<string, unknown>, to: Tween["to"]) => void motion.tweens.push({ el, from, to }),
  },
}));
const entrance = vi.hoisted(() => vi.fn<(kind: string, el: Element | null) => boolean>(() => motion.plays));
vi.mock("@/lib/motion/entrance", () => ({ entrancePlays: entrance }));

import { Reveal } from "./Reveal";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  motion.plays = true;
  motion.tweens.length = 0;
  motion.scopes.length = 0;
  motion.revert.mockReset();
  entrance.mockClear();
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
});

const cards = (n: number) => Array.from({ length: n }, (_, i) => <article key={i} data-fn-reveal="" id={`c${i}`} />);

describe("Reveal", () => {
  it("wraps its children in the desktop entrance", () => {
    act(() => root.render(<Reveal>{cards(1)}</Reveal>));
    const wrap = host.firstElementChild!;
    expect(wrap.getAttribute("data-entrance")).toBe("desktop");
    expect(wrap.querySelector("#c0")).not.toBeNull();
    expect(entrance).toHaveBeenCalledWith("desktop", wrap);
  });

  it("raises each marked element as it scrolls into view, scoped to itself", () => {
    act(() =>
      root.render(
        <Reveal>
          {cards(2)}
          <p>unmarked</p>
        </Reveal>,
      ),
    );
    expect(motion.scopes).toEqual([host.firstElementChild]);
    expect(motion.tweens.map((t) => t.el.id)).toEqual(["c0", "c1"]);
    const [first] = motion.tweens;
    expect(first.from).toEqual({ opacity: 0, y: 30 });
    expect(first.to).toMatchObject({ opacity: 1, y: 0, duration: 1, ease: "power3.out" });
    expect(first.to.scrollTrigger).toEqual({ trigger: first.el, start: "top 90%", once: true });
  });

  it("staggers the ones already on screen, at most six steps, and starts the rest as they arrive", () => {
    const below = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return { top: this.id === "c9" ? window.innerHeight + 10 : 0 } as DOMRect;
    });
    act(() => root.render(<Reveal>{cards(10)}</Reveal>));
    const delays = motion.tweens.map((t) => t.to.delay as number);
    expect(delays.slice(0, 3).map((d) => +d.toFixed(2))).toEqual([0, 0.08, 0.16]);
    expect(+delays[7].toFixed(2)).toBe(0.48);
    expect(+delays[8].toFixed(2)).toBe(0.48);
    expect(delays[9]).toBe(0);
    below.mockRestore();
  });

  it("touches nothing where the entrance does not play", () => {
    motion.plays = false;
    act(() => root.render(<Reveal>{cards(3)}</Reveal>));
    expect(motion.scopes).toHaveLength(0);
    expect(motion.tweens).toHaveLength(0);
  });

  it("undoes its tweens when it goes", () => {
    act(() => root.render(<Reveal>{cards(1)}</Reveal>));
    expect(motion.revert).not.toHaveBeenCalled();
    act(() => root.unmount());
    expect(motion.revert).toHaveBeenCalledTimes(1);
    root = createRoot(host);
  });
});
