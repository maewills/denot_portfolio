"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "@/lib/gsap";
import { setSmoothScroll } from "@/lib/page-hold";
import { holdTopEdge } from "@/lib/top-edge";

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Skip Lenis on touch/mobile devices (Samsung Android, iPhone, etc.)
    // Native scroll on mobile is already smooth and Lenis can conflict with
    // Android's hardware-accelerated touch scrolling, causing stuttering/freezing
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) {
      // Still sync GSAP ScrollTrigger with native scroll on mobile
      window.addEventListener("scroll", ScrollTrigger.update, { passive: true });
      return () => window.removeEventListener("scroll", ScrollTrigger.update);
    }

    const lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      smoothWheel: true,
    });

    // A trackpad pull down at the top of the page (macOS 27's pull to
    // refresh) must not reload it: Lenis lets some of that gesture through.
    const letGoTop = holdTopEdge();

    // Keep GSAP ScrollTrigger in sync with Lenis
    lenis.on("scroll", ScrollTrigger.update);
    // a sheet over the page (the phone menu) stops it while it is open
    setSmoothScroll(lenis);

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);

    return () => {
      letGoTop();
      setSmoothScroll(null);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
