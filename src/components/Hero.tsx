"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { HauntedScene } from "./HauntedScene";
import { MoonMinimal } from "./MoonMinimal";
import { Handwritten, writingTimes } from "@/components/ornaments/Handwritten";
import { Bookplate } from "@/components/ornaments/Ornaments";
import { TitleFlight } from "@/components/TitleFlight";
import { makeT, type Words } from "@/lib/copy/words";
import { Decorations } from "@/components/season/Decorations";
import { HERO_LANDSCAPE } from "@/lib/season/scenery";
import { entrancePlays } from "@/lib/motion/entrance";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Hero: Vintage Halloween storybook entrance                               */
/*  GSAP SplitText timeline · Three.js atmospheric canvas · ink typography   */
/* ─────────────────────────────────────────────────────────────────────────── */

/** When the pencilled name starts to be written, after the intro has cleared (ms). */
const FLYLEAF_AT = 3200;

/** On a touch screen, how long each part of the hero takes to fade up into place. */
const REVEAL_MS = 1000;

export function Hero({ words }: { words: Words }) {
  const t = makeT(words);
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

    // The words wait, unseen from the first paint, for this opening to bring
    // them in (globals.css, "Entrances"), unless motion is unwelcome or
    // script came too late and CSS has shown them already.
    const plays = entrancePlays("motion", sectionRef.current);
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

    if (!plays) {
      // No opening: everything is simply there (with reduced motion the night
      // is not drawn at all, globals.css)
      clearTimeout(safetyTimer);
      showAllContent();
      return;
    }

    if (isTouch) {
      clearTimeout(safetyTimer);

      // The overlay fade is handled entirely by the CSS animation on
      // .hero-overlay (pointer: coarse media query in globals.css).
      // Using CSS avoids React re-render races (e.g. isMobile state in
      // page.tsx re-rendering Hero and resetting the inline opacity).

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
        el.style.transition = `opacity ${REVEAL_MS}ms ease-out, transform ${REVEAL_MS}ms ease-out`;
      });

      const timers = revealDelays.flatMap((delay, i) => [
        setTimeout(() => {
          const el = els[i];
          if (el) {
            el.style.opacity = "1";
            el.style.transform = "translateY(0)";
          }
        }, delay),
        // Revealed: the fade is the intro's alone. Left on, it would make the
        // title's flight (TitleFlight.tsx), which hides the heading and
        // clears the line above it as the page scrolls, trail a second behind.
        setTimeout(() => {
          const el = els[i];
          if (el) {
            el.style.transition = "";
            el.style.transform = "";
          }
        }, delay + REVEAL_MS + 50),
      ]);

      return () => {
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
          // the letters are hidden now, so the heading itself can stop waiting
          gsap.set(headlineRef.current, { opacity: 1 });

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
          // GSAP or SplitText failed (e.g. Samsung font/WebGL issue): reveal everything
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
      // Opens on its own night: a change of season starts the page again (lib/season/store.ts).
      data-season-opening=""
      // Its words are unseen from the first paint until the opening brings them in
      data-entrance="motion"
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
          filter: "var(--hero-grade)",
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
          filter: "var(--hero-grade-soft)",
          opacity: 0.2,
        }}
        aria-hidden="true"
      />

      {/* ── Extended warm paper wash for better blending ─────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgb(var(--k-242-228-196) / 0.74) 0%, rgb(var(--k-232-212-160) / 0.68) 45%, rgb(var(--k-232-210-155) / 0.82) 85%, rgb(var(--k-242-228-196) / 0.4) 100%)",
          maskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
          bottom: "-30vh" // Extended into next section
        }}
        aria-hidden="true"
      />

      {/* ── Festive: eyes, lights, blossom or fireflies in the trees (off by default) ── */}
      <Decorations land={HERO_LANDSCAPE} id="hero-scene" />

      {/* ── Three.js WebGL atmospheric background ─────────────────────── */}
      <HauntedScene />

      {/* ── Dark cinematic overlay (fades out on load) ─────────────────── */}
      {/* On mobile: CSS .hero-overlay animation handles the fade (immune to
          React re-renders). On desktop: GSAP tweens opacity directly.
          No inline opacity here: React must not override JS/CSS values.  */}
      <div
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none hero-overlay"
        style={{
          background:
            "radial-gradient(ellipse at center, rgb(var(--night-rgb) / 0.85) 0%, rgb(var(--night-rgb) / 0.92) 100%)",
          zIndex: 10,
        }}
        aria-hidden="true"
      />

      {/* ── Moon: glowing PNG, behind hero text ─────────────────────────────── */}
      <MoonMinimal alt={t("hero.moon.alt")} />

      {/* ── Content ────────────────────────────────────────────────────── */}
      {/* Pencilled inside the cover by a previous owner */}
      <div className="flyleaf flyleaf-late" aria-hidden="true">
        {/* written in once the intro has cleared: the name, then the note under it */}
        <Handwritten text={t("ex.flyleaf.name")} className="hand" delay={FLYLEAF_AT} />
        <Handwritten text={t("ex.flyleaf.note")} className="hand" delay={FLYLEAF_AT + writingTimes(t("ex.flyleaf.name")).total + 250} />
      </div>

      <div className="relative container w-full pl-8 lg:pl-16" style={{ zIndex: 20 }}>

        {/* Pre-heading */}
        <div
          ref={preheadRef}
          data-enter=""
          className="flex items-center gap-4 mb-12 hero-prehead"
        >
          <span className="orn-fleuron" aria-hidden="true" />
          <p
            className="text-caption font-medium tracking-widest uppercase whitespace-nowrap"
            style={{ color: "var(--color-ash)", letterSpacing: "0.26em" }}
          >
            {t("hero.prehead")}
          </p>
          <span className="orn-fleuron orn-fleuron-flip" aria-hidden="true" />
        </div>

        {/* ── Headline ──────────────────────────────── */}
        <div className="lg:max-w-[80%]">
          <h1
            ref={headlineRef}
            data-hero-title
            data-enter=""
            className="text-display"
            style={{
              fontSize: "clamp(5rem, 12vw, 11rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1,
              fontWeight: 400,
              color: "var(--color-ink)",
            }}
          >
            {t("hero.title")}
          </h1>
        </div>

        {/* ── Sub-headline ──────────────────────────────────── */}
        <div className="mt-8 mb-16">
          <h2
            ref={subheadRef}
            data-enter=""
            className="text-display"
            style={{
              fontSize: "clamp(2rem, 4vw, 3.2rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1,
              fontWeight: 400,
              color: "var(--color-charcoal)",
            }}
          >
            {t("hero.subtitle")}
          </h2>
        </div>

        {/* ── Body text ──────────────────────────────────────── */}
        <div className="mt-14 flex items-start gap-12">
          <div className="container-content">
            <p
              ref={bodyRef}
              data-enter=""
              className="text-body text-lg lg:text-xl mb-12"
              style={{ lineHeight: "1.75" }}
            >
              {t("hero.body")}
            </p>

            {/* CTAs */}
            <div ref={ctasRef} data-enter="" data-track-location="hero" className="flex flex-wrap gap-4" style={{ paddingTop: '2rem', paddingBottom: '2rem' }}>
              <a
                href="/portfolio"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-large"
              >
                {t("hero.cta.portfolio")}
              </a>
              <a
                href="mailto:hello@denot.app"
                className="btn btn-secondary btn-large btn-arrow"
              >
                {t("hero.cta.hello")}
              </a>
            </div>

            {/* The bookplate: the one stamp on this screen */}
            <div className="hero-bookplate hero-late">
              <Bookplate top={t("ex.bookplate.top")} bottom={t("ex.bookplate.bottom")} />
            </div>
          </div>
        </div>
      </div>

      {/* On the first scroll the title travels up into the nav and becomes the logo */}
      <TitleFlight text={t("hero.title")} />

      {/* ── Scroll indicator ───────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        data-enter=""
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        style={{ zIndex: 20 }}
        aria-hidden="true"
      >
        <p
          className="text-xs font-medium tracking-widest uppercase"
          style={{ color: "var(--color-mist)", letterSpacing: "0.22em", fontFamily: "var(--font-sans)" }}
        >
          {t("hero.scroll")}
        </p>
        <span
          style={{
            display: "block",
            width: "2.2rem",
            height: "1rem",
            marginTop: "0.9rem",
            transform: "rotate(90deg)",
            background: "var(--orn-pencil-arrow) center / contain no-repeat",
          }}
        />
      </div>
    </section>
  );
}
