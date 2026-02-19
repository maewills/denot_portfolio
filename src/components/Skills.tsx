"use client";

import { motion, useReducedMotion } from "framer-motion";

const SKILLS = [
  { label: "Product Thinking", description: "Problem framing, roadmaps, tradeoffs" },
  { label: "UX Design", description: "Flows, prototypes, research synthesis" },
  { label: "iOS Development", description: "Swift, SwiftUI, Apple frameworks" },
  { label: "TypeScript", description: "End-to-end type safety, DX-first" },
  { label: "React / Next.js", description: "Web apps, SSR, performance" },
  { label: "Design Systems", description: "Tokens, components, documentation" },
  { label: "AI-Enabled Workflows", description: "LLM integration, prompt design" },
  { label: "API Design", description: "REST, GraphQL, Supabase, CloudKit" },
  { label: "Accessibility", description: "WCAG 2.1 AA, semantic HTML, ARIA" },
];

export function Skills() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="skills"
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
              Capabilities
            </p>
          </div>
          <h2
            className="font-display leading-none"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.4rem, 5vw, 3.8rem)",
              color: "var(--color-ink)",
              letterSpacing: "-0.01em",
            }}
          >
            The instruments.
          </h2>
        </motion.div>

        {/* Skills grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px"
          style={{ backgroundColor: "var(--color-rule)" }}>
          {SKILLS.map((skill, i) => (
            <motion.div
              key={skill.label}
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{
                duration: 0.55,
                delay: i * 0.06,
                ease: "easeOut",
              }}
              className="px-7 py-7 transition-colors duration-300 group"
              style={{ backgroundColor: "var(--color-paper)" }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.backgroundColor =
                  "var(--color-paper-dark)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.backgroundColor =
                  "var(--color-paper)";
              }}
            >
              <div className="flex items-start gap-3">
                <span
                  className="mt-2 shrink-0"
                  style={{
                    width: "4px",
                    height: "4px",
                    borderRadius: "50%",
                    backgroundColor: "var(--color-mist)",
                    display: "inline-block",
                  }}
                />
                <div>
                  <p
                    className="font-medium text-sm mb-1.5"
                    style={{
                      color: "var(--color-ink)",
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    {skill.label}
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{
                      color: "var(--color-ash)",
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    {skill.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
