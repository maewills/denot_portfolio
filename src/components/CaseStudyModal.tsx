"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Project } from "@/types";
import { Ghost } from "./illustrations/Ghost";
import { Moon } from "./illustrations/Moon";
import { Cat } from "./illustrations/Cat";
import { Pumpkin } from "./illustrations/Pumpkin";

interface CaseStudyModalProps {
  project: Project | null;
  onClose: () => void;
}

function ProjectIllustration({
  type,
  className,
}: {
  type: Project["illustration"];
  className?: string;
}) {
  const props = { className, style: { color: "var(--color-mist)" } as React.CSSProperties };
  switch (type) {
    case "ghost":
      return <Ghost {...props} />;
    case "moon":
      return <Moon {...props} />;
    case "cat":
      return <Cat {...props} />;
    case "pumpkin":
      return <Pumpkin {...props} />;
    case "witch":
      return <Ghost {...props} />; // Using Ghost as fallback for witch
    case "doggo":
      return <Ghost {...props} />; // Using Ghost as fallback for doggo
  }
}

export function CaseStudyModal({ project, onClose }: CaseStudyModalProps) {
  const reducedMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Focus management & keyboard close
  useEffect(() => {
    if (!project) return;
    const prev = document.activeElement as HTMLElement;
    closeRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [project, onClose]);

  return (
    <>
      {project &&
        createPortal(
          <AnimatePresence>
            <>
              {/* Overlay */}
              <motion.div
                key="overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.3 }}
                className="fixed inset-0 modal-overlay modal-overlay-top"
                style={{ 
                  backgroundColor: "rgba(26, 23, 20, 0.7)",
                  zIndex: 99999999,
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  pointerEvents: 'auto'
                }}
                onClick={onClose}
                aria-hidden="true"
              />

              {/* Panel */}
              <motion.div
                key="panel"
                initial={
                  reducedMotion ? { opacity: 0 } : { x: "100%", opacity: 0.8 }
                }
                animate={{ x: 0, opacity: 1 }}
                exit={
                  reducedMotion ? { opacity: 0 } : { x: "100%", opacity: 0.8 }
                }
                transition={{
                  duration: reducedMotion ? 0.01 : 0.55,
                  ease: "easeOut",
                }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                className="fixed top-0 right-0 bottom-0 w-full md:w-[680px] lg:w-[760px] overflow-y-auto modal-panel-top"
                style={{ 
                  backgroundColor: "var(--color-paper)",
                  zIndex: 99999999,
                  position: 'fixed',
                  top: 0,
                  right: 0,
                  bottom: 0,
                  paddingLeft: '1rem',
                  paddingRight: '1rem',
                  pointerEvents: 'auto'
                }}
              >
            {/* Inner content */}
            <div className="px-5 md:px-8 lg:px-14 py-8 md:py-12 lg:py-16">
              {/* Close button */}
              <div className="flex justify-between items-start mb-14">
                <div>
                  <p
                    className="text-xs tracking-widest uppercase mb-2 font-medium"
                    style={{
                      color: "var(--color-ash)",
                      letterSpacing: "0.18em",
                    }}
                  >
                    Case Study
                  </p>
                  <div
                    className="w-8 h-px"
                    style={{ backgroundColor: "var(--color-rule)" }}
                  />
                </div>
                <button
                  ref={closeRef}
                  onClick={onClose}
                  className="flex items-center gap-2 text-sm font-medium transition-colors duration-200 mt-1"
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
                  aria-label="Close case study"
                >
                  <span className="text-xl leading-none">←</span>
                  <span>Close</span>
                </button>
              </div>

              {/* Header */}
              <div className="mb-12">
                <div className="flex items-center gap-3 mb-4">
                  <span className="seal-dot" />
                  <span
                    className="text-xs font-medium tracking-widest uppercase"
                    style={{ color: "var(--color-ash)", letterSpacing: "0.14em" }}
                  >
                    {project.role} · {project.year}
                  </span>
                </div>
                <h2
                  id="modal-title"
                  className="font-display mb-4 leading-none"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "clamp(2.8rem, 7vw, 5rem)",
                    color: "var(--color-ink)",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {project.name}
                </h2>
                <p
                  className="text-xl leading-relaxed"
                  style={{
                    color: "var(--color-charcoal)",
                    fontFamily: "var(--font-sans)",
                  }}
                >
                  {project.tagline}
                </p>
              </div>

              {/* Stack */}
              <div className="flex flex-wrap gap-2 mb-14">
                {project.stack.map((tech) => (
                  <span
                    key={tech}
                    className="text-xs font-medium px-3 py-1.5 border"
                    style={{
                      borderColor: "var(--color-rule)",
                      color: "var(--color-ash)",
                      fontFamily: "var(--font-sans)",
                    }}
                  >
                    {tech}
                  </span>
                ))}
              </div>

              {/* Tarot divider */}
              <div className="divider-tarot mb-12">
                <span
                  className="text-xs tracking-widest uppercase"
                  style={{ letterSpacing: "0.14em", whiteSpace: "nowrap" }}
                >
                  The Work
                </span>
              </div>

              {/* Problem */}
              <div className="mb-12">
                <h3
                  className="font-display text-2xl mb-4"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--color-ink)",
                  }}
                >
                  Problem
                </h3>
                <p
                  className="text-base leading-relaxed"
                  style={{
                    color: "var(--color-charcoal)",
                    fontFamily: "var(--font-sans)",
                    lineHeight: "1.8",
                  }}
                >
                  {project.problem}
                </p>
              </div>

              {/* Approach */}
              <div className="mb-12">
                <h3
                  className="font-display text-2xl mb-4"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--color-ink)",
                  }}
                >
                  Approach
                </h3>
                <p
                  className="text-base leading-relaxed"
                  style={{
                    color: "var(--color-charcoal)",
                    fontFamily: "var(--font-sans)",
                    lineHeight: "1.8",
                  }}
                >
                  {project.approach}
                </p>
              </div>

              {/* Outcomes */}
              <div className="mb-12">
                <h3
                  className="font-display text-2xl mb-5"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--color-ink)",
                  }}
                >
                  Outcomes
                </h3>
                <ul className="space-y-3">
                  {project.outcomes.map((outcome, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-4 text-base"
                      style={{
                        color: "var(--color-charcoal)",
                        fontFamily: "var(--font-sans)",
                      }}
                    >
                      <span
                        className="mt-2.5 shrink-0"
                        style={{
                          width: "4px",
                          height: "4px",
                          borderRadius: "50%",
                          backgroundColor: "var(--color-seal)",
                          display: "inline-block",
                        }}
                      />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tarot divider */}
              <div className="divider-tarot mb-10">
                <span
                  className="text-xs tracking-widest uppercase"
                  style={{ letterSpacing: "0.14em", whiteSpace: "nowrap" }}
                >
                  Field Notes
                </span>
              </div>

              {/* Field Notes */}
              <div
                className="p-7 mb-12 border-l-2"
                style={{
                  backgroundColor: "var(--color-paper-dark)",
                  borderColor: "var(--color-seal)",
                }}
              >
                <ul className="space-y-5">
                  {project.fieldNotes.map((note, i) => (
                    <li
                      key={i}
                      className="text-sm leading-relaxed"
                      style={{
                        color: "var(--color-charcoal)",
                        fontFamily: "var(--font-sans)",
                        lineHeight: "1.8",
                      }}
                    >
                      <span
                        className="font-medium mr-2"
                        style={{ color: "var(--color-ash)" }}
                      >
                        {String(i + 1).padStart(2, "0")} —
                      </span>
                      {note}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Illustration footer */}
              <div className="flex items-center justify-between pt-8 border-t"
                style={{ borderColor: "var(--color-rule)" }}>
                <button
                  onClick={onClose}
                  className="text-sm font-medium flex items-center gap-2 transition-colors duration-200"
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
                  ← Back to work
                </button>
                <div aria-hidden="true">
                  <ProjectIllustration
                    type={project.illustration}
                    className="w-12 h-14 opacity-30"
                  />
                </div>
              </div>
            </div>
          </motion.div>
            </>
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
