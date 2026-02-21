"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { projects } from "@/data/projects";
import { Project } from "@/types";
import { CaseStudyModal } from "./CaseStudyModal";

/* ── Illustration images for each project ─────────────────────────────────── */
const ILLUS_MAP: Record<Project["illustration"], string> = {
  ghost:   "/ghost%201.png",
  moon:    "/moon.png",
  cat:     "/cat%201.png",
  pumpkin: "/pumpkin%201.png",
};

const ILLUS_HOVER_MAP: Record<Project["illustration"], string> = {
  ghost:   "/ghost%202.png",
  moon:    "/moon.png",
  cat:     "/cat%202.png",
  pumpkin: "/pumpkin%202.png",
};

/* ── Left page — illustration + title ────────────────────────────────────── */
function LeftPage({ project, pageNum, total }: { project: Project; pageNum: number; total: number }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      className="book-left-page relative flex flex-col items-center justify-center overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d4bc88 100%)",
        borderRight: "3px solid rgba(26,15,2,0.15)",
        boxShadow: "inset -8px 0 20px rgba(26,15,2,0.08)",
        minHeight: "520px",
        padding: "3rem 2.5rem",
      }}
    >
      {/* Corner ornaments */}
      <span className="book-corner book-corner-tl" aria-hidden="true" />
      <span className="book-corner book-corner-tr" aria-hidden="true" />
      <span className="book-corner book-corner-bl" aria-hidden="true" />
      <span className="book-corner book-corner-br" aria-hidden="true" />

      {/* Chapter label */}
      <p
        className="tracking-widest uppercase mb-6 text-center"
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "0.62rem",
          color: "var(--color-pumpkin)",
          letterSpacing: "0.24em",
          opacity: 0.9,
        }}
      >
        ✦ Chapter {pageNum} of {total} ✦
      </p>

      {/* Illustration */}
      <div
        className="relative mb-6 cursor-pointer select-none"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{ transition: "transform 0.4s cubic-bezier(0.16,1,0.3,1)" }}
      >
        <Image
          src={hover ? ILLUS_HOVER_MAP[project.illustration] : ILLUS_MAP[project.illustration]}
          alt={project.name}
          width={200}
          height={200}
          unoptimized
          priority={pageNum === 1}
          style={{
            objectFit: "contain",
            filter: "drop-shadow(0 8px 20px rgba(26,15,2,0.18))",
            transform: hover ? "scale(1.06) translateY(-4px)" : "scale(1) translateY(0)",
            transition: "transform 0.4s cubic-bezier(0.16,1,0.3,1)",
          }}
        />
      </div>

      {/* Project name */}
      <h3
        className="text-center mb-3"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(2.2rem, 4vw, 3.2rem)",
          color: "var(--color-ink)",
          letterSpacing: "-0.02em",
          lineHeight: 1,
        }}
      >
        {project.name}
      </h3>

      {/* Year + role badge */}
      <div
        className="flex items-center gap-2 mt-1"
        style={{ fontFamily: "var(--font-sans)", fontSize: "0.7rem", color: "var(--color-ash)" }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
          style={{ backgroundColor: "var(--color-pumpkin)" }}
        />
        {project.year} · {project.role}
      </div>
    </div>
  );
}

/* ── Right page — project details ────────────────────────────────────────── */
function RightPage({ project, onOpen }: { project: Project; onOpen: (p: Project) => void }) {
  return (
    <div
      className="book-right-page relative flex flex-col overflow-hidden"
      style={{
        background: "linear-gradient(225deg, #f2e4c4 0%, #edd5a4 60%, #e0c888 100%)",
        boxShadow: "inset 8px 0 20px rgba(26,15,2,0.06)",
        minHeight: "520px",
        padding: "3rem 2.5rem",
      }}
    >
      {/* Corner ornaments */}
      <span className="book-corner book-corner-tl" aria-hidden="true" />
      <span className="book-corner book-corner-tr" aria-hidden="true" />
      <span className="book-corner book-corner-bl" aria-hidden="true" />
      <span className="book-corner book-corner-br" aria-hidden="true" />

      {/* Section label */}
      <p
        className="mb-5"
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "0.62rem",
          color: "var(--color-ash)",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
        }}
      >
        — Case Study
      </p>

      {/* Tagline */}
      <h4
        className="font-display italic mb-5"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.25rem, 2.5vw, 1.7rem)",
          color: "var(--color-ink)",
          lineHeight: 1.25,
          fontStyle: "italic",
        }}
      >
        &ldquo;{project.tagline}&rdquo;
      </h4>

      {/* Ornament rule */}
      <div
        className="mb-5"
        style={{
          height: "1px",
          background: "linear-gradient(90deg, var(--color-rule), transparent)",
          opacity: 0.6,
        }}
      />

      {/* Problem */}
      <div className="mb-5">
        <p
          className="mb-1.5"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: "0.62rem",
            color: "var(--color-pumpkin)",
            letterSpacing: "0.2em",
            textTransform: "uppercase",
          }}
        >
          The Problem
        </p>
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: "0.88rem",
            color: "var(--color-charcoal)",
            lineHeight: 1.75,
          }}
        >
          {project.problem}
        </p>
      </div>

      {/* Outcomes */}
      <div className="mb-5 flex-1">
        <p
          className="mb-2"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: "0.62rem",
            color: "var(--color-pumpkin)",
            letterSpacing: "0.2em",
            textTransform: "uppercase",
          }}
        >
          Outcomes
        </p>
        <ul className="space-y-1.5">
          {project.outcomes.slice(0, 3).map((o, i) => (
            <li
              key={i}
              className="flex items-start gap-2"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.82rem",
                color: "var(--color-charcoal)",
                lineHeight: 1.6,
              }}
            >
              <span style={{ color: "var(--color-pumpkin)", marginTop: "0.2em", flexShrink: 0 }}>✦</span>
              {o}
            </li>
          ))}
        </ul>
      </div>

      {/* Stack tags */}
      <div className="flex flex-wrap gap-1.5 mb-6">
        {project.stack.slice(0, 4).map((tech) => (
          <span
            key={tech}
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.65rem",
              color: "var(--color-ash)",
              border: "1px solid var(--color-rule)",
              padding: "0.2rem 0.55rem",
              letterSpacing: "0.05em",
            }}
          >
            {tech}
          </span>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={() => onOpen(project)}
        className="group flex items-center gap-3 w-fit"
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: "0.8rem",
          fontWeight: 500,
          color: "var(--color-ink)",
          background: "none",
          border: "2px solid var(--color-ink)",
          padding: "0.65rem 1.4rem",
          cursor: "pointer",
          transition: "background 0.25s, color 0.25s",
        }}
        onMouseEnter={(e) => {
          const el = e.currentTarget;
          el.style.background = "var(--color-ink)";
          el.style.color = "var(--color-paper)";
        }}
        onMouseLeave={(e) => {
          const el = e.currentTarget;
          el.style.background = "none";
          el.style.color = "var(--color-ink)";
        }}
      >
        <span>Read the full study</span>
        <span style={{ transition: "transform 0.25s" }} className="group-hover:translate-x-1">→</span>
      </button>
    </div>
  );
}

/* ── Projects section ─────────────────────────────────────────────────────── */
export function Projects() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipping, setFlipping]     = useState(false);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  const rightPageRef = useRef<HTMLDivElement>(null);
  const sectionRef   = useRef<HTMLElement>(null);
  const headerRef    = useRef<HTMLDivElement>(null);
  const bookRef      = useRef<HTMLDivElement>(null);

  const n = projects.length;

  /* Header entrance animation */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      if (headerRef.current?.children) {
        gsap.from(Array.from(headerRef.current.children), {
          opacity: 0, y: 30, stagger: 0.1, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: headerRef.current, start: "top 85%", once: true },
        });
      }
      gsap.from(bookRef.current, {
        opacity: 0, y: 50, scale: 0.97, duration: 1.1, ease: "power3.out",
        scrollTrigger: { trigger: bookRef.current, start: "top 82%", once: true },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  /* Page turn */
  const turnPage = useCallback(
    (dir: "next" | "prev") => {
      if (flipping || !rightPageRef.current) return;
      setFlipping(true);

      const tl = gsap.timeline();
      // Phase 1: current right page folds away (0 → -90)
      tl.to(rightPageRef.current, {
        rotateY: dir === "next" ? -90 : 90,
        duration: 0.45,
        ease: "power2.in",
        transformOrigin: "left center",
      })
      // Phase 2: swap content at the midpoint (page is edge-on, invisible)
      .call(() => {
        setCurrentIdx((prev) => {
          if (dir === "next") return (prev + 1) % n;
          return (prev - 1 + n) % n;
        });
        gsap.set(rightPageRef.current, { rotateY: dir === "next" ? 90 : -90 });
      })
      // Phase 3: new right page unfolds in (90 → 0)
      .to(rightPageRef.current, {
        rotateY: 0,
        duration: 0.45,
        ease: "power2.out",
        transformOrigin: "left center",
        onComplete: () => setFlipping(false),
      });
    },
    [flipping, n]
  );

  /* Keyboard navigation */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") turnPage("next");
      if (e.key === "ArrowLeft")  turnPage("prev");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [turnPage]);

  const current = projects[currentIdx];

  return (
    <>
      <section
        ref={sectionRef}
        id="work"
        className="w-full relative overflow-hidden"
        style={{
          background: "linear-gradient(180deg, var(--color-midnight) 0%, #1e0f38 50%, var(--color-midnight) 100%)",
          borderTop: "4px solid rgba(212,184,96,0.3)",
          borderBottom: "4px solid rgba(212,184,96,0.3)",
          paddingTop: "5rem",
          paddingBottom: "6rem",
        }}
      >
        {/* Starfield atmosphere */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 30%, rgba(212,184,96,0.06) 0%, transparent 40%), " +
              "radial-gradient(circle at 80% 70%, rgba(122,74,175,0.08) 0%, transparent 35%)",
          }}
        />

        <div className="max-w-6xl mx-auto px-4 lg:px-10">
          {/* Section header */}
          <div ref={headerRef} className="mb-12 text-center">
            <p
              className="mb-4 tracking-widest uppercase"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.65rem",
                color: "rgba(212,184,96,0.8)",
                letterSpacing: "0.26em",
              }}
            >
              ✦ Selected Work ✦
            </p>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(2.8rem, 6vw, 4.8rem)",
                color: "var(--color-paper)",
                letterSpacing: "-0.025em",
                lineHeight: 1,
              }}
            >
              Four quiet labors.
            </h2>
          </div>

          {/* ── THE BOOK ─────────────────────────────────────────────────── */}
          <div
            ref={bookRef}
            style={{
              perspective: "2800px",
              perspectiveOrigin: "50% 40%",
            }}
          >
            <div
              className="book-spread grid grid-cols-1 lg:grid-cols-2"
              style={{
                boxShadow:
                  "0 30px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(212,184,96,0.2), inset 0 0 60px rgba(26,15,2,0.08)",
                borderRadius: "2px",
                overflow: "hidden",
                transformStyle: "preserve-3d",
              }}
            >
              {/* Left page */}
              <LeftPage project={current} pageNum={currentIdx + 1} total={n} />

              {/* Right page — this is the leaf that turns */}
              <div
                ref={rightPageRef}
                style={{ transformStyle: "preserve-3d", transformOrigin: "left center" }}
              >
                <RightPage project={current} onOpen={setActiveProject} />
              </div>
            </div>
          </div>

          {/* ── Navigation ───────────────────────────────────────────────── */}
          <div className="flex items-center justify-center gap-8 mt-10">
            <button
              onClick={() => turnPage("prev")}
              disabled={flipping}
              aria-label="Previous project"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.5rem",
                color: flipping ? "rgba(212,184,96,0.3)" : "rgba(212,184,96,0.85)",
                background: "none",
                border: "none",
                cursor: flipping ? "default" : "pointer",
                transition: "color 0.2s, transform 0.2s",
                lineHeight: 1,
              }}
              onMouseEnter={(e) => !flipping && ((e.currentTarget as HTMLElement).style.transform = "translateX(-4px)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.transform = "translateX(0)")}
            >
              ←
            </button>

            {/* Page dots */}
            <div className="flex items-center gap-3">
              {projects.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (i !== currentIdx && !flipping) {
                      const dir = i > currentIdx ? "next" : "prev";
                      // Multi-step: just jump directly
                      if (!flipping && rightPageRef.current) {
                        setFlipping(true);
                        gsap.to(rightPageRef.current, {
                          rotateY: dir === "next" ? -90 : 90,
                          duration: 0.35,
                          ease: "power2.in",
                          transformOrigin: "left center",
                          onComplete: () => {
                            setCurrentIdx(i);
                            gsap.set(rightPageRef.current, { rotateY: dir === "next" ? 90 : -90 });
                            gsap.to(rightPageRef.current, {
                              rotateY: 0,
                              duration: 0.35,
                              ease: "power2.out",
                              transformOrigin: "left center",
                              onComplete: () => setFlipping(false),
                            });
                          },
                        });
                      }
                    }
                  }}
                  aria-label={`Go to project ${i + 1}`}
                  style={{
                    width: i === currentIdx ? "28px" : "8px",
                    height: "8px",
                    borderRadius: "4px",
                    background: i === currentIdx ? "rgba(212,184,96,0.9)" : "rgba(212,184,96,0.25)",
                    border: "none",
                    cursor: "pointer",
                    transition: "all 0.4s cubic-bezier(0.16,1,0.3,1)",
                    padding: 0,
                  }}
                />
              ))}
            </div>

            <button
              onClick={() => turnPage("next")}
              disabled={flipping}
              aria-label="Next project"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.5rem",
                color: flipping ? "rgba(212,184,96,0.3)" : "rgba(212,184,96,0.85)",
                background: "none",
                border: "none",
                cursor: flipping ? "default" : "pointer",
                transition: "color 0.2s, transform 0.2s",
                lineHeight: 1,
              }}
              onMouseEnter={(e) => !flipping && ((e.currentTarget as HTMLElement).style.transform = "translateX(4px)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.transform = "translateX(0)")}
            >
              →
            </button>
          </div>

          {/* Page corner hint */}
          <p
            className="text-center mt-4"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.65rem",
              color: "rgba(212,184,96,0.35)",
              letterSpacing: "0.12em",
            }}
          >
            Use ← → arrow keys to navigate
          </p>
        </div>
      </section>

      <CaseStudyModal project={activeProject} onClose={() => setActiveProject(null)} />
    </>
  );
}
