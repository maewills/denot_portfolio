"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { LeafHandle } from "./PageLeaf";
import {
  clickDirection,
  dragProgress,
  dragSpan,
  easeInOut,
  easeOut,
  linear,
  modeForWidth,
  releaseVelocity,
  settleDuration,
  settles,
  turnDuration,
  turnTarget,
  type FolioMode,
  type TurnMethod,
} from "./flip-math";

/** The turn being drawn: the page between work `a` and work `a + 1` is in the air. */
export type StagedTurn = {
  a: number;
  mode: FolioMode;
  /** Width of one page in px, measured when the turn began. */
  width: number;
  /** The pose the page mounts in. */
  start: number;
};

type Plan =
  | { kind: "play"; from: number; to: number; duration: number; ease: (t: number) => number; target: number; method: TurnMethod }
  | { kind: "drag" }
  | { kind: "peek" };

type Drag = {
  x: number;
  y: number;
  id: number;
  locked: boolean;
  dir: 1 | -1;
  target: number;
  origin: number;
  span: number;
  mode: FolioMode;
  lastX: number;
  lastT: number;
  velocity: number;
};

type FlipOptions = {
  count: number;
  index: number;
  setIndex: (index: number) => void;
  /** With reduced motion a turn is an instant swap. */
  reducedMotion: boolean;
  onTurned?: (index: number, method: TurnMethod) => void;
};

/** A drag has to move this far sideways before it counts as a turn, not a tap. */
const DRAG_LOCK = 8;
/** A riffle through several pages turns each one quickly. */
const RIFFLE_MS = 430;
/** How far the first page lifts when the book comes into view. */
const PEEK = 0.1;

/** One page or two, and how wide a page is, as the stylesheet has laid the book out. */
function measureBook(el: HTMLElement | null): { mode: FolioMode; width: number } {
  if (!el) return { mode: "spread", width: 0 };
  // The stylesheet decides one page or two (--cols); fall back to the width
  // where custom properties cannot be read.
  const cols = Number(getComputedStyle(el).getPropertyValue("--cols"));
  const twoUp = cols ? cols === 2 : modeForWidth(el.clientWidth) === "spread";
  const width = el.getBoundingClientRect().width;
  return twoUp ? { mode: "spread", width: width / 2 } : { mode: "leaf", width };
}

/**
 * The page-turn engine. It decides which turn is in the air (`staged`, which
 * Folio renders), and then moves that page frame by frame through `leaf`.
 */
export function useFlip({ count, index, setIndex, reducedMotion, onTurned }: FlipOptions) {
  const book = useRef<HTMLDivElement>(null);
  const [staged, setStaged] = useState<StagedTurn | null>(null);
  const leaf = useRef<LeafHandle>(null);
  const at = useRef(index);
  const raf = useRef(0);
  const progress = useRef(0);
  /** The turn under way, if any: while there is one, the book is busy. */
  const plan = useRef<Plan | null>(null);
  const queued = useRef<number | null>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const unswallow = useRef(0);
  const turnRef = useRef<(dir: 1 | -1, method: TurnMethod, riffle?: boolean) => boolean>(() => false);

  useEffect(() => {
    if (!plan.current) at.current = index;
  }, [index]);

  /** Stop whatever is moving: no frame is drawn after this, and no turn is under way. */
  const halt = useCallback(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    plan.current = null;
  }, []);

  /**
   * Begin `next`: the page between work `a` and `a + 1` goes into the air,
   * posed at `start`, measured as `measured`. It moves once it is rendered
   * (the layout effect below).
   */
  const stage = useCallback((next: Plan, a: number, start: number, { mode, width }: ReturnType<typeof measureBook>) => {
    plan.current = next;
    progress.current = start;
    setStaged({ a, mode, width, start });
  }, []);

  /**
   * The drag is over, however it ended (let go, turned at once for reduced
   * motion, cut short by a resize). The click a locked drag ends with is
   * swallowed, and only that one: a moment later a click turns pages again.
   */
  const endDrag = useCallback(() => {
    drag.current = null;
    if (!swallowClick.current) return;
    window.clearTimeout(unswallow.current);
    unswallow.current = window.setTimeout(() => {
      swallowClick.current = false;
    }, 60);
  }, []);

  const pose = useCallback((value: number) => {
    progress.current = value;
    leaf.current?.set(value);
  }, []);

  const animate = useCallback(
    (from: number, to: number, duration: number, ease: (t: number) => number, done: () => void) => {
      cancelAnimationFrame(raf.current);
      const began = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - began) / duration));
        pose(from + (to - from) * ease(t));
        if (t < 1) raf.current = requestAnimationFrame(step);
        else {
          raf.current = 0;
          done();
        }
      };
      raf.current = requestAnimationFrame(step);
    },
    [pose]
  );

  /**
   * Whether a new turn may start. The corner lift on arrival is only a hint,
   * so the reader's own turn cuts it short; any other turn runs to its end.
   */
  const free = useCallback((): boolean => {
    if (!plan.current) return true;
    if (plan.current.kind !== "peek") return false;
    halt();
    return true;
  }, [halt]);

  /** Land on `target`: the page in the air is put away and the book rests there. */
  const finish = useCallback(
    (target: number, method?: TurnMethod) => {
      halt();
      const moved = target !== at.current;
      at.current = target;
      setStaged(null);
      setIndex(target);
      if (moved && method) onTurned?.(target, method);
      const next = queued.current;
      if (next === null || next === target) {
        queued.current = null;
        return;
      }
      // Still pages to go on a jump: turn the next one once this has been drawn.
      requestAnimationFrame(() => turnRef.current(next > target ? 1 : -1, "nav", true));
    },
    [halt, onTurned, setIndex]
  );

  const turn = useCallback(
    (dir: 1 | -1, method: TurnMethod, riffle = false): boolean => {
      if (!free()) return false;
      const target = turnTarget(at.current, dir, count);
      if (target === null) {
        queued.current = null;
        return false;
      }
      if (reducedMotion) {
        finish(target, method);
        return true;
      }
      const measured = measureBook(book.current);
      const from = dir > 0 ? 0 : 1;
      const duration = riffle ? RIFFLE_MS : turnDuration(measured.mode);
      stage({ kind: "play", from, to: 1 - from, duration, ease: riffle ? linear : easeInOut, target, method }, Math.min(at.current, target), from, measured);
      return true;
    },
    [count, finish, free, reducedMotion, stage]
  );

  useEffect(() => {
    turnRef.current = turn;
  }, [turn]);

  /** Go straight to a work, riffling through any pages in between. */
  const goTo = useCallback(
    (target: number, method: TurnMethod = "nav") => {
      if (target === at.current || target < 0 || target >= count || !free()) return;
      // With reduced motion there are no pages to riffle through: go straight there.
      if (reducedMotion) {
        queued.current = null;
        finish(target, method);
        return;
      }
      const far = Math.abs(target - at.current) > 1;
      queued.current = far ? target : null;
      turn(target > at.current ? 1 : -1, method, far);
    },
    [count, finish, free, reducedMotion, turn]
  );

  /** Lift the corner of the first page once, to show that it turns. */
  const peek = useCallback(() => {
    if (plan.current || reducedMotion || at.current !== 0 || count < 2) return;
    stage({ kind: "peek" }, 0, 0, measureBook(book.current));
  }, [count, reducedMotion, stage]);

  // The page in the air exists in the DOM only after `staged` is rendered, so
  // the motion starts here, before the browser paints it.
  useLayoutEffect(() => {
    if (!staged) return;
    const current = plan.current;
    if (!current) return;
    if (current.kind === "play") {
      animate(current.from, current.to, current.duration, current.ease, () => finish(current.target, current.method));
    } else if (current.kind === "peek") {
      animate(0, PEEK, 650, easeOut, () => animate(PEEK, 0, 800, easeInOut, () => finish(0)));
    } else {
      pose(progress.current);
    }
  }, [animate, finish, pose, staged]);

  // A page measured for one width cannot finish its turn at another.
  useEffect(() => {
    const el = book.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      const current = plan.current;
      if (!current) return;
      queued.current = null;
      endDrag();
      finish(current.kind === "play" ? current.target : at.current);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [endDrag, finish]);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      window.clearTimeout(unswallow.current);
    },
    []
  );

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (event.button > 0 || (plan.current && plan.current.kind !== "peek")) return;
    // A press on a link or button is that control's. A turn begun there would
    // end with the control firing too: the page turns and its link opens.
    if ((event.target as Element).closest("a, button")) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
      locked: false,
      dir: 1,
      target: 0,
      origin: at.current,
      span: 1,
      mode: "spread",
      lastX: event.clientX,
      lastT: event.timeStamp,
      velocity: 0,
    };
  }, []);

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || event.pointerId !== d.id) return;
      const dx = event.clientX - d.x;
      const dy = event.clientY - d.y;
      if (!d.locked) {
        // Mostly vertical: the visitor is scrolling the page, not turning one.
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
          drag.current = null;
          return;
        }
        if (Math.abs(dx) < DRAG_LOCK) return;
        const dir = dx < 0 ? 1 : -1;
        const target = turnTarget(at.current, dir, count);
        if (target === null || !free()) {
          drag.current = null;
          return;
        }
        swallowClick.current = true;
        if (reducedMotion) {
          endDrag();
          finish(target, "drag");
          return;
        }
        const measured = measureBook(book.current);
        const from = dir > 0 ? 0 : 1;
        Object.assign(d, { locked: true, dir, target, mode: measured.mode, span: dragSpan(measured.width, measured.mode) });
        stage({ kind: "drag" }, Math.min(at.current, target), from, measured);
        try {
          event.currentTarget.setPointerCapture(event.pointerId);
        } catch {
          // Capture is a nicety; the drag still works without it.
        }
      }
      const dt = Math.max(1, event.timeStamp - d.lastT);
      d.velocity = (event.clientX - d.lastX) / dt;
      d.lastX = event.clientX;
      d.lastT = event.timeStamp;
      pose(dragProgress(dx, d.dir, d.span));
    },
    [count, endDrag, finish, free, pose, reducedMotion, stage]
  );

  const onPointerEnd = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || event.pointerId !== d.id) return;
      endDrag();
      if (!d.locked) return;
      // The speed of the last move counts only if the pointer was still moving as it let go.
      const velocity = releaseVelocity(d.velocity, event.timeStamp - d.lastT);
      const go = settles(progress.current, velocity, d.dir, event.type === "pointercancel");
      const to = go ? (d.dir > 0 ? 1 : 0) : d.dir > 0 ? 0 : 1;
      animate(progress.current, to, settleDuration(to - progress.current, d.mode), easeOut, () =>
        finish(go ? d.target : d.origin, "drag")
      );
    },
    [animate, endDrag, finish]
  );

  /**
   * Pressing the mouse on a page must not start a text selection: dragging a
   * selection scrolls the section sideways under the turning page. That also
   * stops the press from focusing the book, so focus is given by hand: the
   * arrow keys then turn its pages, but the ring that shows the keyboard
   * where it is stays for the keyboard (`focusVisible: false`; a browser
   * that does not know it shows the ring, as before).
   */
  const onMouseDown = useCallback((event: React.MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a, button")) return;
    event.preventDefault();
    event.currentTarget.closest<HTMLElement>("[tabindex]")?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  }, []);

  /** A click on a page turns it; a click on something inside the page does not. */
  const onClick = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      if (swallowClick.current) {
        swallowClick.current = false;
        return;
      }
      if ((event.target as Element).closest("a, button")) return;
      const box = event.currentTarget.getBoundingClientRect();
      turn(clickDirection(event.clientX, box.left, box.width), "click");
    },
    [turn]
  );

  return {
    book,
    staged,
    leaf,
    turn,
    goTo,
    peek,
    bookHandlers: {
      onMouseDown,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      onClick,
    },
  };
}
