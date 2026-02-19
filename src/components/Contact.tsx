"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Pumpkin } from "./illustrations/Pumpkin";

export function Contact() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="contact"
      className="py-24 lg:py-40"
      style={{ borderTop: "1px solid var(--color-rule)" }}
    >
      <div className="max-w-6xl mx-auto px-6 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
          {/* Left: content */}
          <div className="lg:col-span-7">
            {/* Section header */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="mb-12"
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
                  Contact
                </p>
              </div>
              <h2
                className="font-display leading-none mb-6"
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: "clamp(2.8rem, 6vw, 4.5rem)",
                  color: "var(--color-ink)",
                  letterSpacing: "-0.02em",
                }}
              >
                Let&apos;s make
                <br />
                something still.
              </h2>
              <p
                className="text-base leading-relaxed max-w-md"
                style={{
                  color: "var(--color-charcoal)",
                  fontFamily: "var(--font-sans)",
                  lineHeight: "1.8",
                }}
              >
                I take on a small number of focused projects each year. If
                you&apos;re working on something that demands care, I&apos;d
                like to hear about it.
              </p>
            </motion.div>

            {/* Availability */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
              className="flex items-center gap-3 mb-10 p-5 border"
              style={{
                borderColor: "var(--color-rule)",
                backgroundColor: "var(--color-paper-dark)",
              }}
            >
              <span className="seal-dot" />
              <div>
                <p
                  className="text-sm font-medium"
                  style={{ color: "var(--color-ink)", fontFamily: "var(--font-sans)" }}
                >
                  Available for new projects
                </p>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}
                >
                  Taking limited engagements from Q3 2026 onward
                </p>
              </div>
            </motion.div>

            {/* Email CTA */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.25, ease: "easeOut" }}
              className="mb-12"
            >
              <a
                href="mailto:hello@eliasvann.com"
                className="inline-flex items-center gap-3 px-8 py-3.5 text-sm font-medium transition-all duration-300"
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
                <span className="seal-dot" style={{ backgroundColor: "var(--color-paper)", opacity: 0.6 }} />
                hello@eliasvann.com
              </a>
            </motion.div>

            {/* Social links */}
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.35, ease: "easeOut" }}
              className="flex gap-8"
            >
              {[
                { label: "GitHub", href: "https://github.com/eliasvann" },
                {
                  label: "LinkedIn",
                  href: "https://linkedin.com/in/eliasvann",
                },
                { label: "Read.cv", href: "https://read.cv/eliasvann" },
              ].map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium hover-underline transition-colors duration-200"
                  style={{
                    color: "var(--color-ash)",
                    fontFamily: "var(--font-sans)",
                  }}
                  onMouseEnter={(e) =>
                    ((e.currentTarget as HTMLElement).style.color =
                      "var(--color-ink)")
                  }
                  onMouseLeave={(e) =>
                    ((e.currentTarget as HTMLElement).style.color =
                      "var(--color-ash)")
                  }
                >
                  {link.label} ↗
                </a>
              ))}
            </motion.div>
          </div>

          {/* Right: pumpkin illustration */}
          <motion.div
            initial={reducedMotion ? { opacity: 0.1 } : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, delay: 0.4 }}
            className="lg:col-span-5 flex items-center justify-center lg:justify-end pt-8 lg:pt-0"
            aria-hidden="true"
          >
            <Pumpkin
              className="w-44 h-48 lg:w-64 lg:h-72 illus-float"
              style={{ color: "var(--color-charcoal)", opacity: 0.20 } as React.CSSProperties}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
