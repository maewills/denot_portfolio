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
      className="relative min-h-screen flex items-center pt-16 overflow-hidden"
    >
      {/* Background moon — top right */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.08 }}
        transition={{ duration: 1.5, delay: 0.8 }}
        className="absolute top-20 right-6 lg:right-20 pointer-events-none illus-float"
        aria-hidden="true"
      >
        <Moon
          className="w-28 h-28 lg:w-44 lg:h-44"
          style={{ color: "var(--color-charcoal)" }}
        />
      </motion.div>

      {/* Subtle vertical rule — far left */}
      <div
        className="absolute left-0 top-32 bottom-0 w-px hidden lg:block"
        style={{ backgroundColor: "var(--color-rule)", opacity: 0.5 }}
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-12 w-full py-24 lg:py-0">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Content column */}
          <div className="lg:col-span-8 xl:col-span-7">

            {/* Pre-heading */}
            <motion.p
              initial={reducedMotion ? undefined : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
              className="text-xs font-medium tracking-widest uppercase mb-10"
              style={{ color: "var(--color-ash)", letterSpacing: "0.18em" }}
            >
              App Developer &amp; Product Designer
            </motion.p>

            {/* H1 */}
            <motion.h1
              initial={reducedMotion ? undefined : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.22, ease: EASE }}
              className="font-display text-ink leading-none mb-10"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(3.5rem, 9vw, 8rem)",
                letterSpacing: "-0.01em",
                lineHeight: "0.94",
              }}
            >
              I build calm
              <br />
              apps with
              <br />
              <em style={{ fontStyle: "italic", color: "var(--color-ink)" }}>
                teeth.
              </em>
            </motion.h1>

            {/* Tarot divider rule */}
            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.38, ease: EASE }}
              className="mb-10"
            >
              <div
                className="w-20 h-px"
                style={{ backgroundColor: "var(--color-mist)" }}
              />
            </motion.div>

            {/* Subheading */}
            <motion.p
              initial={reducedMotion ? undefined : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.44, ease: EASE }}
              className="text-lg lg:text-xl leading-relaxed max-w-lg mb-14"
              style={{
                color: "var(--color-charcoal)",
                lineHeight: "1.75",
                fontFamily: "var(--font-sans)",
              }}
            >
              Product-minded developer building focused, considered tools at
              the intersection of clarity and craft — iOS, web, and wherever
              the work demands.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={reducedMotion ? undefined : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.54, ease: EASE }}
              className="flex flex-wrap gap-4"
            >
              <a
                href="#work"
                className="inline-flex items-center gap-3 px-8 py-3.5 text-sm font-medium transition-all duration-300"
                style={{
                  backgroundColor: "var(--color-ink)",
                  color: "var(--color-paper)",
                  fontFamily: "var(--font-sans)",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor =
                    "var(--color-charcoal)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.backgroundColor =
                    "var(--color-ink)";
                }}
              >
                <span className="seal-dot" />
                View Projects
              </a>
              <a
                href="#contact"
                className="inline-flex items-center px-8 py-3.5 text-sm font-medium border transition-all duration-300"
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

          {/* Ghost illustration column */}
          <div className="lg:col-span-4 xl:col-span-5 flex items-center justify-center lg:justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.15 }}
              transition={{ duration: 1.4, delay: 0.9 }}
              className="illus-float"
              aria-hidden="true"
            >
              <Ghost
                className="w-48 h-60 lg:w-64 lg:h-80"
                style={{ color: "var(--color-charcoal)" }}
              />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.4 }}
        transition={{ duration: 1, delay: 1.4 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3"
        aria-hidden="true"
      >
        <p
          className="text-xs tracking-widest uppercase"
          style={{ color: "var(--color-mist)", letterSpacing: "0.18em" }}
        >
          Scroll
        </p>
        <div
          className="w-px h-10"
          style={{ backgroundColor: "var(--color-rule)" }}
        />
      </motion.div>
    </section>
  );
}
