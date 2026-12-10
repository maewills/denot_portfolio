/**
 * How things leave: a piece of the opening that shows, fades and is taken
 * away (use-fade-away.ts), and what is shown while open and fades out before
 * it is taken away (use-leaving.ts).
 */
import { act, useRef } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useFadeAway, type FadeAway } from "./use-fade-away";
import { useLeaving } from "./use-leaving";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

describe("useFadeAway", () => {
  const SLOW: FadeAway = { after: 1500, transition: "opacity 2s linear", goneAfter: 2100 };
  const QUICK: FadeAway = { after: 800, transition: "opacity 0.5s ease-out", goneAfter: 600, hideAtOnce: true };

  function Piece({ fade }: { fade: FadeAway }) {
    const ref = useRef<HTMLDivElement>(null);
    return useFadeAway(ref, fade) ? <div ref={ref} id="piece" /> : null;
  }
  const piece = () => container.querySelector<HTMLElement>("#piece");

  it("shows, starts to go after its wait, and is taken away once it has gone", () => {
    vi.useFakeTimers();
    act(() => root.render(<Piece fade={SLOW} />));
    act(() => vi.advanceTimersByTime(1499));
    expect(piece()!.style.opacity).toBe("");
    act(() => vi.advanceTimersByTime(1));
    expect(piece()!.style.opacity).toBe("0");
    expect(piece()!.style.transition).toBe("opacity 2s linear");
    // still seen through while it fades
    expect(piece()!.style.visibility).toBe("");
    act(() => vi.advanceTimersByTime(2099));
    expect(piece()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(piece()).toBeNull();
  });

  it("hides at once where it is asked to", () => {
    vi.useFakeTimers();
    act(() => root.render(<Piece fade={QUICK} />));
    act(() => vi.advanceTimersByTime(800));
    expect(piece()!.style.visibility).toBe("hidden");
    act(() => vi.advanceTimersByTime(600));
    expect(piece()).toBeNull();
  });

  it("leaves nothing running when it is taken away early", () => {
    vi.useFakeTimers();
    act(() => root.render(<Piece fade={SLOW} />));
    act(() => vi.advanceTimersByTime(1600));
    act(() => root.render(null));
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("useLeaving", () => {
  const Probe = ({ open, ms }: { open: boolean; ms: number }) => {
    const { drawn, leaving } = useLeaving(open, ms);
    return <p data-drawn={drawn} data-leaving={leaving} />;
  };
  /** What the probe drew last. */
  const seenOf = () => {
    const p = container.querySelector("p")!;
    return { drawn: p.dataset.drawn === "true", leaving: p.dataset.leaving === "true" };
  };

  it("is drawn while open, then leaving for its time, then taken out", () => {
    vi.useFakeTimers();
    act(() => root.render(<Probe open={false} ms={200} />));
    expect(seenOf()).toEqual({ drawn: false, leaving: false });
    act(() => root.render(<Probe open ms={200} />));
    expect(seenOf()).toEqual({ drawn: true, leaving: false });
    act(() => root.render(<Probe open={false} ms={200} />));
    expect(seenOf()).toEqual({ drawn: true, leaving: true });
    act(() => vi.advanceTimersByTime(199));
    expect(seenOf().drawn).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(seenOf()).toEqual({ drawn: false, leaving: false });
  });

  it("is taken out at once with no time to leave in, and reopened mid-leave stays", () => {
    vi.useFakeTimers();
    act(() => root.render(<Probe open ms={0} />));
    act(() => root.render(<Probe open={false} ms={0} />));
    expect(seenOf()).toEqual({ drawn: false, leaving: false });
    act(() => root.render(<Probe open ms={200} />));
    act(() => root.render(<Probe open={false} ms={200} />));
    act(() => root.render(<Probe open ms={200} />));
    act(() => vi.advanceTimersByTime(500));
    expect(seenOf()).toEqual({ drawn: true, leaving: false });
  });
});
