"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { HauntedScene } from "./HauntedScene";
import { MoonMinimal } from "./MoonMinimal";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Hero — Vintage Halloween storybook entrance                               */
/*  GSAP SplitText timeline · Three.js atmospheric canvas · ink typography   */
/* ─────────────────────────────────────────────────────────────────────────── */

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgImageRef = useRef<HTMLDivElement>(null);
  const bgImageRef2 = useRef<HTMLDivElement>(null); // Additional parallax layer
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subheadRef = useRef<HTMLHeadingElement>(null);
  const preheadRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    // ── Guaranteed fallback: force-show all content ──────────────────────
    // This runs if GSAP fails, is too slow, or WebGL crashes on Samsung
    const showAllContent = () => {
      const overlay = overlayRef.current;
      const elements = [headlineRef.current, subheadRef.current, preheadRef.current, bodyRef.current, ctasRef.current, scrollRef.current];
      if (overlay) {
        overlay.style.transition = "opacity 1.5s ease-out";
        overlay.style.opacity = "0";
        overlay.style.pointerEvents = "none";
      }
      elements.forEach((el) => {
        if (el) {
          el.style.opacity = "1";
          el.style.transform = "none";
          el.style.clipPath = "none";
          (el.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = "none";
        }
      });
    };

    // Safety net: if GSAP doesn't finish within 8s, reveal everything
    const safetyTimer = setTimeout(showAllContent, 8000);

    if (prefersReduced) {
      // Reduced-motion users: show everything immediately, no animation
      clearTimeout(safetyTimer);
      const els = [headlineRef.current, subheadRef.current, preheadRef.current, bodyRef.current, ctasRef.current, scrollRef.current];
      els.forEach((el) => {
        if (el) { el.style.opacity = "1"; el.style.transform = "none"; el.style.clipPath = "none"; }
      });
      return () => clearTimeout(safetyTimer);
    }

    if (isTouch) {
      clearTimeout(safetyTimer);

      const overlay = overlayRef.current;

      // Cancel the CSS keyframe animation — it uses ease-out which burns through
      // most of the opacity in the first 0.5s, making the purple disappear instantly.
      // We drive the fade ourselves with a plain linear transition instead.
      if (overlay) {
        overlay.style.animation = "none";
        overlay.style.webkitAnimation = "none";
        overlay.style.opacity = "1";
      }

      // Hold the purple overlay for 0.8s, then fade it out linearly over 3s.
      const overlayFadeTimer = setTimeout(() => {
        if (overlay) {
          overlay.style.transition = "opacity 3s linear";
          // Force a synchronous reflow so the browser commits the transition
          // declaration before we change opacity. Without this, mobile browsers
          // may see both changes in the same frame and skip the transition.
          void overlay.offsetHeight;
          overlay.style.opacity = "0";
          overlay.style.pointerEvents = "none";
        }
      }, 800);

      const els = [
        preheadRef.current,
        headlineRef.current,
        subheadRef.current,
        bodyRef.current,
        ctasRef.current,
        scrollRef.current,
      ] as const;

      // Content reveals staggered to start mid-fade and finish just after overlay clears.
      // Overlay: 0.8s hold + 3s fade = fully clear at 3800ms.
      const revealDelays = [2800, 3100, 3400, 3700, 4000, 4300];

      els.forEach((el) => {
        if (!el) return;
        el.style.opacity = "0";
        el.style.transform = "translateY(16px)";
        el.style.clipPath = "none";
        (el.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = "none";
        el.style.transition = "opacity 1s ease-out, transform 1s ease-out";
      });

      const timers = revealDelays.map((delay, i) =>
        setTimeout(() => {
          const el = els[i];
          if (el) {
            el.style.opacity = "1";
            el.style.transform = "translateY(0)";
          }
        }, delay)
      );

      return () => {
        clearTimeout(overlayFadeTimer);
        timers.forEach(clearTimeout);
      };
    }

    // ── Wait for fonts before running SplitText (prevents Samsung failures) ──
    const runAnimations = () => {
      const ctx = gsap.context(() => {
        try {
          // ── Initial hidden states ──────────────────────────────────────
          gsap.set(overlayRef.current, { opacity: 1 });
          gsap.set(preheadRef.current, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
          gsap.set(subheadRef.current, { opacity: 0, y: 24 });
          gsap.set(bodyRef.current, { opacity: 0, y: 28 });
          gsap.set(ctasRef.current, { opacity: 0, y: 24 });
          gsap.set(scrollRef.current, { opacity: 0 });

          // ── SplitText headline ─────────────────────────────────────────
          const split = new SplitText(headlineRef.current, {
            type: "chars,lines",
            charsClass: "split-char",
            linesClass: "overflow-hidden",
          });

          gsap.set(split.chars, { opacity: 0, y: "120%", rotateX: -80 });

          // ── Master timeline ────────────────────────────────────────────
          const tl = gsap.timeline({
            defaults: { ease: "power4.out" },
            onComplete: () => clearTimeout(safetyTimer),
          });

          // Atmospheric overlay fades (slow, lingering purple)
          tl.to(overlayRef.current, { opacity: 0, duration: 5.5, ease: "power2.inOut" }, 0);

          // Pre-heading wipes left-to-right
          tl.to(
            preheadRef.current,
            { opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "power3.out" },
            0.6
          );

          // Headline chars cascade up from below
          tl.to(
            split.chars,
            {
              opacity: 1,
              y: "0%",
              rotateX: 0,
              duration: 1.0,
              stagger: { amount: 0.7, ease: "power2.out" },
              ease: "power3.out",
            },
            0.85
          );

          // Sub-headline rises
          tl.to(subheadRef.current, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, 1.6);

          // Body paragraph rises
          tl.to(bodyRef.current, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, 2.0);

          // CTAs
          tl.to(ctasRef.current, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 2.3);

          // Scroll indicator
          tl.to(scrollRef.current, { opacity: 1, duration: 0.8, ease: "power2.inOut" }, 2.8);

          // ── Background fade on scroll ────────────────────────────────────
          if (bgImageRef.current) {
            gsap.to(bgImageRef.current, {
              opacity: 0,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "bottom 80%",
                scrub: 1.5,
              },
            });
          }

          if (bgImageRef2.current) {
            gsap.to(bgImageRef2.current, {
              opacity: 0,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top 20%",
                end: "bottom 60%",
                scrub: 2,
              },
            });
          }

          // Cleanup
          return () => {
            split.revert();
            ScrollTrigger.getAll().forEach((st) => st.kill());
          };
        } catch (err) {
          // GSAP or SplitText failed (e.g. Samsung font/WebGL issue) — reveal everything
          console.warn("[Hero] GSAP animation failed, showing content immediately:", err);
          clearTimeout(safetyTimer);
          showAllContent();
        }
      }, sectionRef);

      return () => ctx.revert();
    };

    // Use document.fonts.ready so SplitText always has loaded fonts
    let cleanup: (() => void) | undefined;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        cleanup = runAnimations();
      }).catch(() => {
        cleanup = runAnimations(); // Run even if fonts API fails
      });
    } else {
      cleanup = runAnimations();
    }

    return () => {
      clearTimeout(safetyTimer);
      cleanup?.();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative min-h-screen flex flex-col justify-center pt-20 pb-28 overflow-hidden hero-section"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* ── Static background image with color overlay treatment ─────────────────── */}
      <div
        ref={bgImageRef}
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          top: "0%",
          bottom: "0%",
          backgroundImage: "url('/denot background transparent bottonm.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 60%",
          filter: "contrast(1.05) saturate(1.1)",
        }}
        aria-hidden="true"
      />

      {/* ── Secondary atmospheric layer ───────────────────────────────────── */}
      <div
        ref={bgImageRef2}
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          top: "0%",
          bottom: "0%",
          backgroundImage: "url('/denot background transparent bottonm.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 50%",
          filter: "blur(3px) contrast(1.1) saturate(1.3)",
          opacity: 0.2,
        }}
        aria-hidden="true"
      />

      {/* ── Extended warm paper wash for better blending ─────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(242,228,196,0.74) 0%, rgba(232,212,160,0.68) 45%, rgba(232,210,155,0.82) 85%, rgba(242,228,196,0.4) 100%)",
          maskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
          bottom: "-30vh" // Extended into next section
        }}
        aria-hidden="true"
      />

      {/* ── Three.js WebGL atmospheric background ─────────────────────── */}
      <HauntedScene />

      {/* ── Dark cinematic overlay (fades out on load) ─────────────────── */}
      {/* CSS animation is the guaranteed fallback; GSAP overrides it on desktop */}
      <div
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(21,12,42,0.85) 0%, rgba(21,12,42,0.92) 100%)",
          zIndex: 10,
          opacity: 1,
        }}
        aria-hidden="true"
      />

      {/* ── Moon — glowing PNG, behind hero text ─────────────────────────────── */}
      <MoonMinimal />

      {/* ── Left accent rule ───────────────────────────────────────────── */}
      <div
        className="absolute left-0 top-0 bottom-0 w-px hidden lg:block z-2"
        style={{
          background:
            "linear-gradient(180deg, transparent, var(--color-rule) 30%, var(--color-rule) 70%, transparent)",
        }}
      />

      {/* ── Content ────────────────────────────────────────────────────── */}
      <div className="relative container w-full pl-8 lg:pl-16" style={{ zIndex: 20 }}>

        {/* Pre-heading */}
        <div
          ref={preheadRef}
          className="flex items-center gap-5 mb-12"
          style={{ clipPath: "inset(0 100% 0 0)" }}
        >
          <div
            className="w-12 h-px"
            style={{ backgroundColor: "var(--color-rule)" }}
          />
          <p
            className="text-caption font-medium tracking-widest uppercase whitespace-nowrap"
            style={{ color: "var(--color-ash)", letterSpacing: "0.26em" }}
          >
            MAKE A MARK
          </p>
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: "var(--color-pumpkin)" }}
          />
        </div>

        {/* ── Headline ──────────────────────────────── */}
        <div className="lg:max-w-[80%]">
          <h1
            ref={headlineRef}
            className="text-display"
            style={{
              fontSize: "clamp(5rem, 12vw, 11rem)",
              letterSpacing: "-0.04em",
              lineHeight: "0.85",
              fontWeight: 400,
              color: "var(--color-ink)",
            }}
          >
            Denot
          </h1>
        </div>

        {/* ── Sub-headline ──────────────────────────────────── */}
        <div className="mt-8 mb-16">
          <h2
            ref={subheadRef}
            className="text-display"
            style={{
              fontSize: "clamp(2rem, 4vw, 3.2rem)",
              letterSpacing: "-0.02em",
              lineHeight: "1.2",
              fontWeight: 400,
              color: "var(--color-charcoal)",
            }}
          >
            AppCraft for the strange.
          </h2>
        </div>

        {/* ── Body text ──────────────────────────────────────── */}
        <div className="mt-14 flex items-start gap-12">
          {/* Vertical accent */}
          <div
            className="hidden lg:block shrink-0 mt-2"
            style={{
              width: "2px",
              height: "120px",
              background: "linear-gradient(180deg, var(--color-pumpkin) 0%, transparent 100%)",
            }}
          />

          <div className="container-content">
            <p
              ref={bodyRef}
              className="text-body text-lg lg:text-xl mb-12"
              style={{ lineHeight: "1.75" }}
            >
              A maker-minded studio for custom apps, story-led sites, and digital worlds.
            </p>

            {/* CTAs */}
            <div ref={ctasRef} className="flex flex-wrap gap-4" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
              <a
                href="#work"
                className="btn btn-primary btn-large"
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: "rgba(242,228,196,0.55)" }}
                />
                View Work
              </a>
              <a
                href="mailto:hello@denot.app"
                className="btn btn-secondary btn-large btn-arrow"
              >
                Say hello!
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Scroll indicator ───────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        style={{ zIndex: 20 }}
        aria-hidden="true"
      >
        <p
          className="text-xs tracking-widest uppercase"
          style={{ color: "var(--color-mist)", letterSpacing: "0.22em", fontFamily: "var(--font-sans)" }}
        >
          Scroll…
        </p>
        <div
          className="w-px"
          style={{
            height: "52px",
            background: "linear-gradient(180deg, var(--color-rule) 0%, transparent 100%)",
          }}
        />
        {/* Animated pumpkin dot */}
        <div
          className="w-2 h-2 rounded-full illus-float"
          style={{ backgroundColor: "var(--color-pumpkin)", opacity: 0.7, animationDuration: "2.5s" }}
        />
      </div>
    </section>
  );
}
