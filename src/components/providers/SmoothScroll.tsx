"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { setSmoothScroll } from "@/lib/motion/page-hold";

/** GSAP's own lag smoothing, put back when smooth scrolling stops. */
const LAG_SMOOTHING = [500, 33] as const;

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
      // A click on a link stops the glide first. Without it, a link to a
      // part of the page (the Work page's contents, #mobilefreemondays)
      // clicked while the wheel's glide was still running jumped there, and
      // the glide's next frame pulled the page back: it took a second click.
      stopInertiaOnNavigate: true,
    });

    // Keep GSAP ScrollTrigger in sync with Lenis
    lenis.on("scroll", ScrollTrigger.update);
    // a sheet over the page (the phone menu) stops it while it is open
    setSmoothScroll(lenis);

    // Lenis moves on GSAP's clock, which then never skips ahead after a stall
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(...LAG_SMOOTHING);
      setSmoothScroll(null);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
