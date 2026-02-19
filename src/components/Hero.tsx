"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Ghost } from "./illustrations/Ghost";
import { Moon } from "./illustrations/Moon";

const EASE = "easeOut" as const;

export function Hero() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="hero"
      className="relative min-h-screen flex flex-col justify-center pt-20 pb-24 overflow-hidden"
    >
      {/* ── Large ghost — bleeds off right edge ───────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.22 }}
        transition={{ duration: 1.6, delay: 0.7 }}
        className="absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none illus-float hidden lg:block"
        aria-hidden="true"
        style={{ transform: "translateY(-52%) translateX(8%)" }}
      >
        <Ghost
          className="w-[420px] h-[520px]"
          style={{ color: "var(--color-charcoal)" }}
        />
      </motion.div>

      {/* ── Moon — upper right ────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.18 }}
        transition={{ duration: 1.8, delay: 1.0 }}
        className="absolute top-24 right-8 lg:right-64 pointer-events-none illus-float hidden md:block"
        aria-hidden="true"
      >
        <Moon
          className="w-20 h-20 lg:w-28 lg:h-28"
          style={{ color: "var(--color-charcoal)" }}
        />
      </motion.div>

      {/* ── Ghost — mobile only (smaller, centered) ───────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.12 }}
        transition={{ duration: 1.4, delay: 0.6 }}
        className="absolute right-4 top-28 pointer-events-none illus-float lg:hidden"
        aria-hidden="true"
      >
        <Ghost
          className="w-28 h-36"
          style={{ color: "var(--color-charcoal)" }}
        />
      </motion.div>

      {/* ── Thin left accent rule ─────────────────────────────────────── */}
      <div
        className="absolute left-0 top-0 bottom-0 w-px hidden lg:block"
        style={{ backgroundColor: "var(--color-rule)" }}
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-16 w-full">

        {/* Pre-heading with flanking rules */}
        <motion.div
          initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
          className="flex items-center gap-5 mb-10"
        >
          <div className="w-10 h-px" style={{ backgroundColor: "var(--color-rule)" }} />
          <p
            className="text-xs font-medium tracking-widest uppercase whitespace-nowrap"
            style={{ color: "var(--color-ash)", letterSpacing: "0.22em" }}
          >
            App Developer &amp; Product Designer
          </p>
          <div className="w-10 h-px" style={{ backgroundColor: "var(--color-rule)" }} />
        </motion.div>

        {/* ── Headline ─────────────────────────────────────────────────── */}
        <div className="lg:max-w-[72%]">
          <motion.h1
            initial={reducedMotion ? undefined : { opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.0, delay: 0.2, ease: EASE }}
            className="font-display text-ink"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(4rem, 12vw, 11rem)",
              letterSpacing: "-0.02em",
              lineHeight: "0.92",
              fontWeight: 400,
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
                color: "var(--color-ink)",
              }}
            >
              teeth.
            </em>
          </motion.h1>
        </div>

        {/* ── Rule + body ──────────────────────────────────────────────── */}
        <motion.div
          initial={reducedMotion ? undefined : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
          className="mt-12 flex items-start gap-10"
        >
          {/* Vertical accent */}
          <div
            className="hidden lg:block shrink-0 mt-1"
            style={{
              width: "1px",
              height: "80px",
              backgroundColor: "var(--color-seal)",
            }}
          />
          <div>
            <p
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
            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.68, ease: EASE }}
              className="mt-10 flex flex-wrap gap-4"
            >
              <a
                href="#work"
                className="inline-flex items-center gap-3 px-8 py-4 text-sm font-medium transition-all duration-300"
                style={{
                  backgroundColor: "var(--color-ink)",
                  color: "var(--color-paper)",
                  fontFamily: "var(--font-sans)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor =
                    "var(--color-seal)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor =
                    "var(--color-ink)";
                }}
              >
                <span className="seal-dot" style={{ backgroundColor: "rgba(240,234,216,0.5)" }} />
                View Projects
              </a>
              <a
                href="#contact"
                className="inline-flex items-center px-8 py-4 text-sm font-medium border transition-all duration-300"
                style={{
                  borderColor: "var(--color-rule)",
                  color: "var(--color-charcoal)",
                  fontFamily: "var(--font-sans)",
                }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--color-charcoal)";
                  el.style.color = "var(--color-ink)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLElement;
                  el.style.borderColor = "var(--color-rule)";
                  el.style.color = "var(--color-charcoal)";
                }}
              >
                Contact ↗
              </a>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* ── Scroll indicator ──────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 1.4 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        aria-hidden="true"
      >
        <p
          className="text-xs tracking-widest uppercase"
          style={{ color: "var(--color-mist)", letterSpacing: "0.2em" }}
        >
          Scroll
        </p>
        <div className="w-px h-12" style={{ backgroundColor: "var(--color-rule)" }} />
      </motion.div>
    </section>
  );
}
