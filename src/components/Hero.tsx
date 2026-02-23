"use client";

import { useEffect, useRef, useState } from "react";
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
  const preheadRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      if (prefersReduced) {
        // Skip to final state instantly
        gsap.set(
          [headlineRef.current, preheadRef.current, bodyRef.current, ctasRef.current, scrollRef.current],
          { opacity: 1, y: 0, x: 0, scale: 1 }
        );
        return;
      }

      // ── Initial hidden states ────────────────────────────────────────────
      gsap.set(overlayRef.current, { opacity: 1 });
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

      // Atmospheric overlay fades - more graceful transition
      tl.to(overlayRef.current, { opacity: 0, duration: 3.5, ease: "power2.inOut" }, 0);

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

      // ── Enhanced Parallax background image ────────────────────────────────────────
      if (bgImageRef.current) {
        // Main parallax effect
        gsap.fromTo(
          bgImageRef.current,
          { y: "0%", scale: 1 },
          {
            y: "40%",
            scale: 1.1,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 1.5,
            },
          }
        );

        // Add subtle rotation for more dynamic effect
        gsap.fromTo(
          bgImageRef.current,
          { rotation: 0 },
          {
            rotation: 2,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 2,
            },
          }
        );
      }

      // ── Secondary parallax layer for depth ─────────────────────────────────────
      if (bgImageRef2.current) {
        gsap.fromTo(
          bgImageRef2.current,
          { y: "0%", opacity: 0.3 },
          {
            y: "60%",
            opacity: 0.6,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: 1.8,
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
      {/* ── Enhanced Parallax background image ───────────────────────────────────── */}
      <div
        ref={bgImageRef}
        className="absolute left-0 right-0 pointer-events-none will-change-transform"
        style={{
          top: "-25%",
          bottom: "-25%",
          backgroundImage: "url('/autumn-bg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 65%",
          filter: "contrast(1.1) saturate(1.2)",
          transform: "translateZ(0)", // Hardware acceleration
        }}
        aria-hidden="true"
      />

      {/* ── Secondary parallax layer for added depth ───────────────────────────── */}
      <div
        ref={bgImageRef2}
        className="absolute left-0 right-0 pointer-events-none will-change-transform"
        style={{
          top: "-30%",
          bottom: "-30%",
          backgroundImage: "url('/autumn-bg.png')",
          backgroundSize: "cover",
          backgroundPosition: "center 55%",
          filter: "blur(2px) contrast(1.2) saturate(1.5)",
          opacity: 0.3,
          transform: "translateZ(0) scale(1.05)",
        }}
        aria-hidden="true"
      />

      {/* ── Warm paper wash — blends photo into palette ─────────────────── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(242,228,196,0.74) 0%, rgba(232,212,160,0.68) 45%, rgba(232,210,155,0.82) 100%)",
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

      {/* ── Moon — glowing PNG, behind hero text ─────────────────────────────── */}
      <MoonMinimal />

      {/* ── Left accent rule ───────────────────────────────────────────── */}
      <div
        className="absolute left-0 top-0 bottom-0 w-px hidden lg:block z-20"
        style={{
          background:
            "linear-gradient(180deg, transparent, var(--color-rule) 30%, var(--color-rule) 70%, transparent)",
        }}
      />

      {/* ── Content ────────────────────────────────────────────────────── */}
      <div className="relative z-30 container w-full pl-8 lg:pl-16">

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
            Making. Marking. Meaning.
          </p>
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: "var(--color-pumpkin)" }}
          />
        </div>

        {/* ── Headline ──────────────────────────────────────── */}
        <div className="lg:max-w-[80%]" style={{ perspective: "600px" }}>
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
            className="text-display"
            style={{
              fontSize: "clamp(2rem, 4vw, 3.2rem)",
              letterSpacing: "-0.02em",
              lineHeight: "1.2",
              fontWeight: 400,
              color: "var(--color-charcoal)",
            }}
          >
            Making. Marking. Meaning.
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
              We design and build carefully considered apps, websites, and digital worlds — 
              where craft, atmosphere, and engineering meet.
            </p>

            {/* CTAs */}
            <div ref={ctasRef} className="flex flex-wrap gap-4">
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
                href="#contact"
                className="btn btn-secondary btn-large btn-arrow"
              >
                Start a Project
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
