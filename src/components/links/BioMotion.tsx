"use client";

import { useEffect } from "react";

import {
  approach,
  clamp,
  layerShift,
  lean,
  pointerUnit,
  rise,
  scrollProgress,
  tiltUnit,
  translate,
} from "@/lib/links/parallax";

/** The share of the gap to the pointer closed each 60th of a second: slow
 *  enough to feel like weight, quick enough to follow. */
const FOLLOW = 0.075;
/** How slowly the phone's resting angle catches up with how it is held now. */
const RECENTRE = 0.004;

type Orientation = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };

/**
 * What moves the link-in-bio page (src/app/links), once it has loaded:
 *
 * - the landscape follows the pointer, or on a phone that reports it without
 *   asking (Android), how the phone is tilted; near layers swing the most;
 * - where the browser cannot tie an animation to the scroll in CSS, it lifts
 *   the layers as the page scrolls (links.css does it everywhere else);
 * - a button leans towards a mouse over it and catches the light where the
 *   mouse is;
 * - a press drops a ring of ink where the finger or the mouse came down.
 *
 * It draws nothing and changes no words. With reduced motion it does nothing
 * at all, and the page is the still painting.
 */
export function BioMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const scene = document.querySelector<HTMLElement>("[data-bio-scene]");
    if (!scene) return;
    scene.dataset.motion = "on";

    const layers = [...scene.querySelectorAll<HTMLElement>(".bio-layer")].map((outer) => ({
      outer,
      art: outer.querySelector<HTMLElement>(".bio-layer-art"),
      depth: Number(outer.style.getPropertyValue("--depth")) || 0,
    }));
    const cssScroll = typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: scroll()");
    const target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let progress = -1;
    let frame = 0;
    let last = 0;

    const draw = (time: number) => {
      frame = 0;
      const dt = last ? Math.min(64, time - last) : 16.7;
      last = time;
      now.x = approach(now.x, target.x, FOLLOW, dt);
      now.y = approach(now.y, target.y, FOLLOW, dt);
      const settled = Math.abs(now.x - target.x) < 0.0005 && Math.abs(now.y - target.y) < 0.0005;
      if (settled) {
        now.x = target.x;
        now.y = target.y;
      }
      const scrolled = cssScroll
        ? 0
        : scrollProgress(window.scrollY, document.documentElement.scrollHeight, window.innerHeight);
      for (const { outer, art, depth } of layers) {
        const shift = layerShift(depth, now, scrolled);
        if (art) art.style.transform = translate(shift.x, shift.y);
        if (!cssScroll && scrolled !== progress) outer.style.transform = rise(shift.rise, shift.scale);
      }
      progress = scrolled;
      if (!settled) request();
      else last = 0;
    };
    const request = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    };

    // The pointer, for a mouse or a pen. A finger scrolls the page instead.
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const unit = pointerUnit(event.clientX, event.clientY, window.innerWidth, window.innerHeight);
      target.x = unit.x;
      target.y = unit.y;
      request();
    };
    const onLeave = (event: MouseEvent) => {
      if (event.relatedTarget) return;
      target.x = 0;
      target.y = 0;
      request();
    };

    // A phone's tilt, where it is offered without asking (iOS asks, and a
    // link-in-bio page has no business asking).
    let rest: { beta: number; gamma: number } | null = null;
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.beta === null || event.gamma === null) return;
      const beta = clamp(event.beta, -90, 90);
      const gamma = clamp(event.gamma, -90, 90);
      rest ??= { beta, gamma };
      rest.beta = approach(rest.beta, beta, RECENTRE, 16.7);
      rest.gamma = approach(rest.gamma, gamma, RECENTRE, 16.7);
      const unit = tiltUnit(beta, gamma, rest);
      target.x = unit.x;
      target.y = unit.y;
      request();
    };
    const tiltOffered =
      window.matchMedia("(pointer: coarse)").matches &&
      "DeviceOrientationEvent" in window &&
      typeof (window.DeviceOrientationEvent as Orientation).requestPermission !== "function";

    const onScroll = () => request();
    const onVisible = () => {
      last = 0;
      request();
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("mouseout", onLeave);
    if (tiltOffered) window.addEventListener("deviceorientation", onTilt);
    if (!cssScroll) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisible);
    request();

    // The buttons: a lean and a light under a mouse, a ring of ink under a press.
    const main = scene.closest("main") ?? document.body;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const button = (event: Event) => (event.target as Element | null)?.closest?.<HTMLElement>(".bio-link");
    const onButtonMove = (event: PointerEvent) => {
      const link = button(event);
      if (!link || event.pointerType === "touch") return;
      const box = link.getBoundingClientRect();
      const at = lean(event.clientX - box.left, event.clientY - box.top, box.width, box.height);
      link.style.setProperty("--ax", String(at.ax));
      link.style.setProperty("--ay", String(at.ay));
      link.style.setProperty("--tilt", `${at.angle}deg`);
      link.style.setProperty("--mx", `${at.mx}%`);
      link.style.setProperty("--my", `${at.my}%`);
    };
    const onButtonLeave = (event: PointerEvent) => {
      const link = event.target as HTMLElement;
      // it settles flat about the axis it last leant on, so the turn eases out
      if (link.classList?.contains("bio-link")) link.style.setProperty("--tilt", "0deg");
    };
    const onPress = (event: PointerEvent) => {
      const host = (event.target as Element | null)?.closest?.<HTMLElement>(".bio-link, .bio-social a");
      if (!host || event.button > 0) return;
      const box = host.getBoundingClientRect();
      const ring = document.createElement("span");
      ring.className = "bio-ripple";
      ring.setAttribute("aria-hidden", "true");
      const size = Math.max(box.width, box.height) * 2.2;
      ring.style.width = ring.style.height = `${size}px`;
      ring.style.left = `${event.clientX - box.left - size / 2}px`;
      ring.style.top = `${event.clientY - box.top - size / 2}px`;
      host.appendChild(ring);
      const gone = () => ring.remove();
      ring.addEventListener("animationend", gone, { once: true });
      window.setTimeout(gone, 1200);
    };

    if (fine) {
      main.addEventListener("pointermove", onButtonMove, { passive: true });
      main.addEventListener("pointerleave", onButtonLeave, { capture: true, passive: true });
    }
    main.addEventListener("pointerdown", onPress, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("mouseout", onLeave);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
      main.removeEventListener("pointermove", onButtonMove);
      main.removeEventListener("pointerleave", onButtonLeave, { capture: true });
      main.removeEventListener("pointerdown", onPress);
      delete scene.dataset.motion;
    };
  }, []);

  return null;
}
