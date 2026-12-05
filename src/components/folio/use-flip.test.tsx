/**
 * The page-turn engine under a drag (use-flip.ts): where a page let go in
 * mid-air comes to rest. A flick turns it, a page held still and let go
 * falls where it is, however fast it was brought there.
 */
import { act, useImperativeHandle, useState, type Ref } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { LeafHandle } from "./PageLeaf";
import { FLICK_WITHIN_MS, type TurnMethod } from "./flip-math";
import { useFlip } from "./use-flip";

/** A book two pages wide: a page is 720px, and a full turn is a drag of 1080px. */
const BOOK_WIDTH = 1440;
const WORKS = 3;

const turned = vi.fn<(index: number, method: TurnMethod) => void>();
/** Every pose the page in the air was given. */
let poses: number[] = [];

function Leaf({ ref }: { ref: Ref<LeafHandle> }) {
  useImperativeHandle(ref, () => ({ set: (progress: number) => void poses.push(progress) }), []);
  return <div data-leaf />;
}

/** The book as Folio wires it, open at the middle work, so a page turns either way. */
function Book({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const [index, setIndex] = useState(1);
  const { book, staged, leaf, bookHandlers } = useFlip({ count: WORKS, index, setIndex, reducedMotion, onTurned: turned });
  return (
    <div ref={book} data-book data-index={index} {...bookHandlers}>
      {staged && <Leaf ref={leaf} />}
    </div>
  );
}

let host: HTMLDivElement;
let root: Root;
/** The clock the pointer's events are stamped with (ms). */
let clock = 0;

const book = () => host.querySelector<HTMLElement>("[data-book]")!;
const at = () => Number(book().dataset.index);
const inTheAir = () => host.querySelector("[data-leaf]") !== null;

/** A pointer event on the book at `x`, `after` ms on from the last one. */
function pointer(type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", x: number, after = 0) {
  clock += after;
  const event = new PointerEvent(type, { bubbles: true, clientX: x, clientY: 450, pointerId: 1, button: 0 });
  Object.defineProperty(event, "timeStamp", { value: clock });
  return act(() => {
    book().dispatchEvent(event);
  });
}

/** Presses at `from` and drags to `to` (fractions of the book's width) in `steps` moves, 8ms apart. */
async function dragTo(from: number, to: number, steps: number) {
  await pointer("pointerdown", from * BOOK_WIDTH);
  for (let step = 1; step <= steps; step++) {
    await pointer("pointermove", (from + ((to - from) * step) / steps) * BOOK_WIDTH, 8);
  }
}

/** Lets the page come to rest. */
const settle = () =>
  act(() => {
    vi.advanceTimersByTime(1_500);
  });

beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance", "Date"] });
  clock = 1_000;
  poses = [];
  turned.mockClear();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(() => root.render(<Book />));
  // jsdom lays nothing out: give the book its width.
  Object.defineProperty(book(), "clientWidth", { configurable: true, value: BOOK_WIDTH });
  book().getBoundingClientRect = () => ({ left: 0, width: BOOK_WIDTH }) as DOMRect;
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

describe("a page let go in mid-air", () => {
  it("a nudge let go as it moves is a flick: the page turns", async () => {
    await dragTo(0.9, 0.86, 4); // 58px in 32ms, a twentieth of the way
    expect(inTheAir()).toBe(true);
    expect(poses.at(-1)).toBeCloseTo(0.053, 2);
    await pointer("pointerup", 0.86 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(2);
    expect(inTheAir()).toBe(false);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("the same nudge, held still and then let go, falls back: it carries no flick", async () => {
    await dragTo(0.9, 0.86, 4);
    await pointer("pointerup", 0.86 * BOOK_WIDTH, 150);
    await settle();
    expect(at()).toBe(1);
    expect(inTheAir()).toBe(false);
    expect(poses.at(-1)).toBe(0);
    expect(turned).not.toHaveBeenCalled();
  });

  it("it is still a flick up to the rest that ends one, and not after", async () => {
    await dragTo(0.9, 0.86, 4);
    await pointer("pointerup", 0.86 * BOOK_WIDTH, FLICK_WITHIN_MS);
    await settle();
    expect(at()).toBe(2);

    await dragTo(0.1, 0.14, 4); // and back the same way, let go a moment later
    await pointer("pointerup", 0.14 * BOOK_WIDTH, FLICK_WITHIN_MS + 1);
    await settle();
    expect(at()).toBe(2);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("a page brought more than a third of the way and held there turns without one", async () => {
    await dragTo(0.9, 0.5, 12); // 576px of 1080
    await pointer("pointerup", 0.5 * BOOK_WIDTH, 400);
    await settle();
    expect(at()).toBe(2);
    expect(poses.at(-1)).toBe(1);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("a page being taken back as it is let go falls back; held still first, it turns", async () => {
    await dragTo(0.9, 0.4, 12);
    await pointer("pointermove", 0.44 * BOOK_WIDTH, 8); // 58px back in 8ms
    await pointer("pointerup", 0.44 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(1);

    await dragTo(0.9, 0.4, 12);
    await pointer("pointermove", 0.44 * BOOK_WIDTH, 8);
    await pointer("pointerup", 0.44 * BOOK_WIDTH, 300);
    await settle();
    expect(at()).toBe(2);
    expect(turned.mock.calls).toEqual([[2, "drag"]]);
  });

  it("a page turning back follows the same rule", async () => {
    await dragTo(0.1, 0.14, 4); // rightwards: back to the work before
    await pointer("pointerup", 0.14 * BOOK_WIDTH, 150);
    await settle();
    expect(at()).toBe(1);
    expect(poses.at(-1)).toBe(1);

    await dragTo(0.1, 0.14, 4);
    await pointer("pointerup", 0.14 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(0);
    expect(turned.mock.calls).toEqual([[0, "drag"]]);
  });

  it("a drag the browser takes away (a cancel) falls back, flick or not", async () => {
    await dragTo(0.9, 0.5, 12);
    await pointer("pointercancel", 0.5 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(1);
    expect(turned).not.toHaveBeenCalled();
  });
});

describe("the click after a drag", () => {
  const click = (x: number) =>
    act(() => {
      book().dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: x }));
    });

  it("the click a drag ends with is swallowed, and the next one turns a page", async () => {
    await dragTo(0.9, 0.3, 12);
    await pointer("pointerup", 0.3 * BOOK_WIDTH, 8);
    await settle();
    expect(at()).toBe(2);
    await click(0.2 * BOOK_WIDTH);
    expect(at()).toBe(2);
    await click(0.2 * BOOK_WIDTH);
    await settle();
    expect(at()).toBe(1);
  });

  it("with reduced motion, a drag turns at once and, let go off the book, swallows no later click", async () => {
    await act(() => root.render(<Book reducedMotion />));
    await dragTo(0.9, 0.8, 3);
    expect(at()).toBe(2);
    // the pointer is let go elsewhere: the book hears no click from it
    await act(() => {
      vi.advanceTimersByTime(100);
    });
    await click(0.2 * BOOK_WIDTH);
    await settle();
    expect(at()).toBe(1);
  });
});
