"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { clamp } from "@/lib/clamp";
import { EVENTS, track } from "@/lib/analytics";
import { prefersReducedMotion } from "@/lib/browser/reduced-motion";

/**
 * The Experience Design slider's page edge (BeforeAfterSlider.tsx): where it
 * rests and how it moves. It opens at 70% with the sign travelling in, and is
 * moved by a mouse (the edge comes to the pointer), a finger or pen (from
 * wherever it lands, a little faster than it travels; a tap sends it there),
 * a trackpad's sideways swipe and the keyboard (the area is a slider). The
 * edge is held as a share of the width, so it holds through a resize.
 *
 * Where the edge is, it says on the area as a slider does: `aria-valuenow`,
 * the page's share in percent, and `aria-valuetext`, those words a screen
 * reader says in place of the bare number (`valueText`, given the page's
 * percent; without it, the number alone).
 *
 * Returns the refs to put on the slider's wrap, its page side, its sign and
 * its draggable area, and whether a drag is under way.
 */
export function useSlideEdge(valueText?: (page: number) => string) {
  const [dragging, setDragging] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);
  const draggerRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  // the latest words, read when the edge is drawn, without setting it up again
  const say = useEffectEvent((page: number) => valueText?.(page) ?? String(page));

  useEffect(() => {
    const beforeAfterWrap = wrapRef.current;
    const afterImgWrap = afterRef.current;
    const dragger = draggerRef.current;
    const draggableArea = areaRef.current;

    if (!beforeAfterWrap || !afterImgWrap || !dragger || !draggableArea) return;

    const reduce = prefersReducedMotion();

    // Where the page's edge sits, as a share of the width (0 = all world,
    // 1 = all page), so it holds through a resize or a turned phone.
    const edge = { at: 0.7 };
    // Where it is heading, which is where the next key press counts from
    let target = edge.at;
    const draw = () => {
      const width = beforeAfterWrap.getBoundingClientRect().width;
      const x = width * edge.at;
      gsap.set(dragger, { x: x - 150 });
      afterImgWrap.style.clipPath = `inset(0px ${width - x}px 0px 0px)`;
      const page = Math.round(edge.at * 100);
      draggableArea.setAttribute("aria-valuenow", String(page));
      draggableArea.setAttribute("aria-valuetext", say(page));
    };
    /** Move the edge: at once while a finger or pointer is on it, or gliding there. */
    const moveTo = (at: number, glide = false) => {
      gsap.killTweensOf(edge);
      gsap.killTweensOf(dragger);
      target = clamp(at);
      if (glide && !reduce) gsap.to(edge, { at: target, duration: 0.45, ease: "power3.out", onUpdate: draw });
      else {
        edge.at = target;
        draw();
      }
    };
    const share = (clientX: number) => {
      const r = beforeAfterWrap.getBoundingClientRect();
      return (clientX - r.left) / r.width;
    };

    // Opening: the page rests at 70% and the sign travels in to its edge
    draw();
    if (!reduce) {
      const rest = beforeAfterWrap.getBoundingClientRect().width * 0.7 - 150;
      gsap.fromTo(dragger, { x: 0 }, { x: rest, duration: 1.5, ease: "power3.out", delay: 0.5 });
    }

    // ── One set of pointer events for mouse, touch and pen ───────────────
    // Mouse: the edge comes to the pointer and follows it.
    // Touch and pen: the edge moves with the finger from wherever it is put
    //   down, a little faster than the finger so a thumb can reach both ends,
    //   and a tap sends it to that spot. `touch-action: pan-y` leaves vertical
    //   scrolling to the browser, which cancels the pointer when it takes over.
    const TOUCH_GAIN = 1.25;
    let pointer: number | null = null;
    let startX = 0;
    let startAt = 0;
    let moved = false;

    const begin = (input: string) => {
      setDragging(true);
      track(EVENTS.sliderDragged, { input });
    };
    const end = () => {
      pointer = null;
      setDragging(false);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointer = e.pointerId;
      startX = e.clientX;
      startAt = edge.at;
      moved = false;
      if (e.pointerType === "mouse") {
        e.preventDefault();
        draggableArea.setPointerCapture(e.pointerId);
        begin("mouse");
        moved = true;
        moveTo(share(e.clientX), true);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (e.pointerType === "mouse") {
        moveTo(share(e.clientX));
        return;
      }
      const travelled = e.clientX - startX;
      if (!moved) {
        if (Math.abs(travelled) < 6) return;
        moved = true;
        draggableArea.setPointerCapture(e.pointerId);
        begin(e.pointerType);
      }
      moveTo(startAt + (travelled / beforeAfterWrap.getBoundingClientRect().width) * TOUCH_GAIN);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (!moved) {
        // a tap: send the edge there
        track(EVENTS.sliderDragged, { input: e.pointerType });
        moveTo(share(e.clientX), true);
      }
      end();
    };
    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerId === pointer) end();
    };

    // A trackpad's sideways swipe, or a tilted wheel
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      moveTo(edge.at - e.deltaX / beforeAfterWrap.getBoundingClientRect().width);
    };

    // The keyboard: the area is a slider
    const onKeyDown = (e: KeyboardEvent) => {
      const step = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, PageDown: -0.2, PageUp: 0.2 }[e.key];
      if (step !== undefined) moveTo(target + step, true);
      else if (e.key === "Home") moveTo(0, true);
      else if (e.key === "End") moveTo(1, true);
      else return;
      e.preventDefault();
    };

    draggableArea.addEventListener("pointerdown", onPointerDown);
    draggableArea.addEventListener("pointermove", onPointerMove);
    draggableArea.addEventListener("pointerup", onPointerUp);
    draggableArea.addEventListener("pointercancel", onPointerCancel);
    draggableArea.addEventListener("wheel", onWheel, { passive: false });
    draggableArea.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", draw);

    return () => {
      gsap.killTweensOf(edge);
      gsap.killTweensOf(dragger);
      draggableArea.removeEventListener("pointerdown", onPointerDown);
      draggableArea.removeEventListener("pointermove", onPointerMove);
      draggableArea.removeEventListener("pointerup", onPointerUp);
      draggableArea.removeEventListener("pointercancel", onPointerCancel);
      draggableArea.removeEventListener("wheel", onWheel);
      draggableArea.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", draw);
    };
  }, []);

  return { wrapRef, afterRef, draggerRef, areaRef, dragging };
}
