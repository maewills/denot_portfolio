"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Cat } from "./illustrations/Cat";

const PRINCIPLES = [
  "Calm is a feature, not an absence of ambition.",
  "Restraint requires more courage than abundance.",
  "Every pixel is a decision — make it deliberately.",
  "Ship with intention, never with urgency.",
  "Good design disappears. Great design is never noticed.",
];

export function About() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="about"
      className="py-24 lg:py-32"
      style={{ borderTop: "1px solid var(--color-rule)" }}
    >
      <div className="max-w-6xl mx-auto px-6 lg:px-12">
        {/* Section header */}
        <motion.div
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="mb-16 lg:mb-20"
        >
          <div className="flex items-center gap-4 mb-8">
            <div
              className="w-8 h-px"
              style={{ backgroundColor: "var(--color-rule)" }}
            />
            <p
              className="text-xs font-medium tracking-widest uppercase"
              style={{ color: "var(--color-ash)", letterSpacing: "0.18em" }}
            >
              The Maker
            </p>
          </div>
          <h2
            className="font-display leading-none"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.8rem, 6vw, 4.5rem)",
              color: "var(--color-ink)",
              letterSpacing: "-0.02em",
            }}
          >
            A brief account.
          </h2>
        </motion.div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          {/* Bio */}
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
            className="lg:col-span-7"
          >
            <div
              className="space-y-5 text-base leading-relaxed mb-14"
              style={{
                color: "var(--color-charcoal)",
                fontFamily: "var(--font-sans)",
                lineHeight: "1.85",
              }}
            >
              <p>
                I make software for people who think before they act. My work
                sits at the overlap of product strategy, interaction design,
                and engineering — which means I can take an idea from a rough
                sketch to a shipped app without losing the thread.
              </p>
              <p>
                Before going independent, I led product at two early-stage
                companies and shipped three apps that collectively reached
                50,000 users. I work alone or in very small teams, which
                keeps the thinking clean.
              </p>
              <p>
                I&apos;m drawn to problems where the solution is quieter than
                expected. Where the right move is to take something away, not
                add to it.
              </p>
            </div>

            {/* Tarot divider */}
            <div className="divider-tarot mb-10">
              <span
                className="text-xs tracking-widest uppercase"
                style={{ letterSpacing: "0.14em", whiteSpace: "nowrap" }}
              >
                Principles
              </span>
            </div>

            {/* Principles */}
            <ul className="space-y-5">
              {PRINCIPLES.map((principle, i) => (
                <motion.li
                  key={i}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.55,
                    delay: 0.2 + i * 0.08,
                    ease: "easeOut",
                  }}
                  className="flex items-start gap-4"
                >
                  <span
                    className="font-display italic text-lg leading-none mt-1 shrink-0"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--color-mist)",
                    }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <p
                    className="text-sm leading-relaxed"
                    style={{
                      color: "var(--color-charcoal)",
                      fontFamily: "var(--font-sans)",
                      lineHeight: "1.75",
                    }}
                  >
                    {principle}
                  </p>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Cat illustration + aside */}
          <motion.div
            initial={reducedMotion ? { opacity: 0.15 } : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, delay: 0.3 }}
            className="lg:col-span-5 flex flex-col items-start lg:items-center gap-10"
          >
            {/* Cat illustration */}
            <div className="relative" aria-hidden="true">
              <Cat
                className="w-44 h-52 lg:w-60 lg:h-72"
                style={{ color: "var(--color-charcoal)", opacity: 0.22 } as React.CSSProperties}
              />
            </div>

            {/* Stats / quick facts */}
            <div
              className="w-full border-t pt-8 space-y-6"
              style={{ borderColor: "var(--color-rule)" }}
            >
              {[
                { label: "Based in", value: "Portland, OR" },
                { label: "Working since", value: "2017" },
                { label: "Apps shipped", value: "12" },
                { label: "Preferred stack", value: "Swift + Next.js" },
              ].map((fact) => (
                <div key={fact.label} className="flex justify-between items-baseline">
                  <span
                    className="text-xs font-medium"
                    style={{ color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}
                  >
                    {fact.label}
                  </span>
                  <span
                    className="text-sm font-medium"
                    style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)" }}
                  >
                    {fact.value}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
