"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { Ghost } from "./illustrations/Ghost";
import { Moon } from "./illustrations/Moon";
import { Bat } from "./illustrations/Bat";
import { HauntedScene } from "./HauntedScene";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  Hero — Vintage Halloween storybook entrance                               */
/*  GSAP SplitText timeline · Three.js atmospheric canvas · ink typography   */
/* ─────────────────────────────────────────────────────────────────────────── */

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const bgImageRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const preheadRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const moonRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const batsRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        // Skip to final state instantly
        gsap.set(
          [headlineRef.current, preheadRef.current, bodyRef.current, ctasRef.current, scrollRef.current, moonRef.current, ghostRef.current, batsRef.current],
          { opacity: 1, y: 0, x: 0, scale: 1 }
        );
        return;
      }

      // ── Initial hidden states ────────────────────────────────────────────
      gsap.set(overlayRef.current, { opacity: 1 });
      gsap.set(moonRef.current, { opacity: 0, scale: 0.7, rotate: -15, y: -30 });
      gsap.set(ghostRef.current, { opacity: 0, x: 60, scale: 0.9 });
      gsap.set(batsRef.current, { opacity: 0 });
      gsap.set(preheadRef.current, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
      gsap.set(bodyRef.current, { opacity: 0, y: 28 });
      gsap.set(ctasRef.current, { opacity: 0, y: 24 });
      gsap.set(scrollRef.current, { opacity: 0 });

      // ── SplitText headline ───────────────────────────────────────────────
      const split = new SplitText(headlineRef.current, {
        type: "chars,lines",
        charsClass: "split-char",
        linesClass: "overflow-hidden",
      });

      gsap.set(split.chars, { opacity: 0, y: "120%", rotateX: -80 });

      // ── Master timeline ──────────────────────────────────────────────────
      const tl = gsap.timeline({
        defaults: { ease: "power4.out" },
      });

      // Atmospheric overlay fades
      tl.to(overlayRef.current, { opacity: 0, duration: 1.8, ease: "power2.inOut" }, 0);

      // Moon drifts in from upper right
      tl.to(
        moonRef.current,
        { opacity: 0.55, scale: 1, rotate: 0, y: 0, duration: 2.0, ease: "power3.out" },
        0.3
      );

      // Ghost materialises from right
      tl.to(
        ghostRef.current,
        { opacity: 0.32, x: 0, scale: 1, duration: 2.2, ease: "power3.out" },
        0.5
      );

      // Bats flit in
      tl.to(batsRef.current, { opacity: 1, duration: 1.2, ease: "power2.inOut" }, 0.8);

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
          stagger: {
            amount: 0.7,
            ease: "power2.out",
          },
          ease: "power3.out",
        },
        0.85
      );

      // Body paragraph rises
      tl.to(bodyRef.current, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" }, 1.5);

      // CTAs
      tl.to(ctasRef.current, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }, 1.75);

      // Scroll indicator
      tl.to(scrollRef.current, { opacity: 1, duration: 0.8, ease: "power2.inOut" }, 2.2);

      // ── Parallax background image ────────────────────────────────────────
      if (bgImageRef.current) {
        gsap.fromTo(
          bgImageRef.current,
          { y: "0%" },
          {
            y: "22%",
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 1.2,
            },
          }
        );
      }

      // Cleanup
      return () => {
        split.revert();
        ScrollTrigger.getAll().forEach((st) => st.kill());
      };
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative min-h-screen flex flex-col justify-center pt-20 pb-28 overflow-hidden"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* ── Parallax background image ───────────────────────────────────── */}
      <div
        ref={bgImageRef}
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          top: "-18%",
          bottom: "-18%",
          backgroundImage: "url('/autumn-bg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 65%",
          willChange: "transform",
        }}
        aria-hidden="true"
      />

      {/* ── Warm paper wash — blends photo into palette ─────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(242,228,196,0.74) 0%, rgba(232,212,160,0.68) 45%, rgba(232,210,155,0.82) 100%)",
          zIndex: 1,
        }}
        aria-hidden="true"
      />

      {/* ── Vignette edge darkening ─────────────────────────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, transparent 45%, rgba(26,15,2,0.22) 100%)",
          zIndex: 2,
        }}
        aria-hidden="true"
      />

      {/* ── Three.js WebGL atmospheric background ─────────────────────── */}
      <HauntedScene />

      {/* ── Dark cinematic overlay (fades out on load) ─────────────────── */}
      <div
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none z-10"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(21,12,42,0.85) 0%, rgba(21,12,42,0.92) 100%)",
        }}
        aria-hidden="true"
      />

      {/* ── Moon — glowing, upper right ────────────────────────────────── */}
      <div
        ref={moonRef}
        className="absolute top-16 right-6 lg:right-24 pointer-events-none z-20 illus-float-slow illus-moon-glow"
        aria-hidden="true"
      >
        <Moon
          className="w-24 h-24 lg:w-40 lg:h-40"
          style={{ color: "var(--color-moon)" }}
        />
      </div>

      {/* ── Ghost — right side, large ──────────────────────────────────── */}
      <div
        ref={ghostRef}
        className="absolute right-0 top-1/2 -translate-y-[52%] translate-x-[12%] pointer-events-none z-20 illus-float hidden lg:block"
        aria-hidden="true"
      >
        <Ghost
          className="w-[380px] h-[480px]"
          style={{ color: "var(--color-charcoal)" }}
        />
      </div>

      {/* ── Bats — scattered ───────────────────────────────────────────── */}
      <div
        ref={batsRef}
        className="absolute inset-0 pointer-events-none z-20"
        aria-hidden="true"
      >
        <div
          className="absolute illus-bat"
          style={{ top: "18%", left: "12%", animationDelay: "0s" }}
        >
          <Bat className="w-12 h-7" style={{ color: "var(--color-charcoal)", opacity: 0.25 }} />
        </div>
        <div
          className="absolute illus-bat hidden md:block"
          style={{ top: "28%", left: "32%", animationDelay: "1.4s", animationDuration: "6s" }}
        >
          <Bat className="w-8 h-5" style={{ color: "var(--color-charcoal)", opacity: 0.18 }} />
        </div>
        <div
          className="absolute illus-bat hidden lg:block"
          style={{ top: "12%", right: "28%", animationDelay: "0.7s", animationDuration: "7s" }}
        >
          <Bat className="w-10 h-6" style={{ color: "var(--color-charcoal)", opacity: 0.2 }} />
        </div>
      </div>

      {/* ── Left accent rule ───────────────────────────────────────────── */}
      <div
        className="absolute left-0 top-0 bottom-0 w-px hidden lg:block z-20"
        style={{
          background:
            "linear-gradient(180deg, transparent, var(--color-rule) 30%, var(--color-rule) 70%, transparent)",
        }}
      />

      {/* ── Content ────────────────────────────────────────────────────── */}
      <div className="relative z-30 max-w-6xl mx-auto px-6 lg:px-16 w-full">

        {/* Pre-heading — clipped wipe reveal */}
        <div
          ref={preheadRef}
          className="flex items-center gap-5 mb-10"
          style={{ clipPath: "inset(0 100% 0 0)" }}
        >
          <div
            className="w-10 h-px"
            style={{ backgroundColor: "var(--color-rule)" }}
          />
          <p
            className="text-xs font-medium tracking-widest uppercase whitespace-nowrap"
            style={{ color: "var(--color-ash)", letterSpacing: "0.22em", fontFamily: "var(--font-sans)" }}
          >
            App Developer &amp; Product Designer
          </p>
          {/* Tiny pumpkin orange dot */}
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: "var(--color-pumpkin)" }}
          />
        </div>

        {/* ── Headline — SplitText target ──────────────────────────────── */}
        <div className="lg:max-w-[70%]" style={{ perspective: "600px" }}>
          <h1
            ref={headlineRef}
            className="font-display"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(4rem, 11.5vw, 10.5rem)",
              letterSpacing: "-0.03em",
              lineHeight: "0.9",
              fontWeight: 400,
              color: "var(--color-ink)",
            }}
          >
            I build calm
            <br />
            <span style={{ paddingLeft: "clamp(1.5rem, 4vw, 4.5rem)" }}>
              apps with
            </span>
            <br />
            <em
              style={{
                fontStyle: "italic",
                fontWeight: 300,
                color: "var(--color-pumpkin)",
              }}
            >
              teeth.
            </em>
          </h1>
        </div>

        {/* ── Rule + body ──────────────────────────────────────────────── */}
        <div className="mt-14 flex items-start gap-10">
          {/* Vertical pumpkin accent */}
          <div
            className="hidden lg:block shrink-0 mt-1"
            style={{
              width: "2px",
              height: "88px",
              background: "linear-gradient(180deg, var(--color-pumpkin) 0%, transparent 100%)",
            }}
          />

          <div>
            <p
              ref={bodyRef}
              className="text-lg lg:text-xl max-w-lg"
              style={{
                color: "var(--color-charcoal)",
                lineHeight: "1.75",
                fontFamily: "var(--font-sans)",
              }}
            >
              Product-minded developer building focused, considered tools at
              the intersection of clarity and craft — iOS, web, and wherever
              the work demands.
            </p>

            {/* CTAs */}
            <div ref={ctasRef} className="mt-10 flex flex-wrap gap-4">
              <a
                href="#work"
                className="group inline-flex items-center gap-3 px-8 py-4 text-sm font-medium transition-all duration-400"
                style={{
                  backgroundColor: "var(--color-ink)",
                  color: "var(--color-paper)",
                  fontFamily: "var(--font-sans)",
                  border: "2px solid var(--color-ink)",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.backgroundColor = "var(--color-pumpkin)";
                  el.style.borderColor = "var(--color-pumpkin)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.backgroundColor = "var(--color-ink)";
                  el.style.borderColor = "var(--color-ink)";
                }}
              >
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-300"
                  style={{ backgroundColor: "rgba(242,228,196,0.55)" }}
                />
                View Projects
              </a>
              <a
                href="#contact"
                className="inline-flex items-center px-8 py-4 text-sm font-medium border-2 transition-all duration-300"
                style={{
                  borderColor: "var(--color-rule)",
                  color: "var(--color-charcoal)",
                  fontFamily: "var(--font-sans)",
                  backgroundColor: "transparent",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--color-pumpkin)";
                  el.style.color = "var(--color-pumpkin)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--color-rule)";
                  el.style.color = "var(--color-charcoal)";
                }}
              >
                Contact ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Scroll indicator ───────────────────────────────────────────── */}
      <div
        ref={scrollRef}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-30"
        aria-hidden="true"
      >
        <p
          className="text-xs tracking-widest uppercase"
          style={{ color: "var(--color-mist)", letterSpacing: "0.22em", fontFamily: "var(--font-sans)" }}
        >
          Scroll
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

      {/* ── Bottom ornament line ───────────────────────────────────────── */}
      <div
        className="absolute bottom-0 left-0 right-0 ornament-line z-30"
        aria-hidden="true"
      />
    </section>
  );
}
