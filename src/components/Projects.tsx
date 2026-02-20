"use client";

import { useState, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { projects } from "@/data/projects";
import { Project } from "@/types";
import { CaseStudyModal } from "./CaseStudyModal";
import { Ghost } from "./illustrations/Ghost";
import { Moon } from "./illustrations/Moon";
import { Cat } from "./illustrations/Cat";
import { Pumpkin } from "./illustrations/Pumpkin";

/* ─── Card illustration ────────────────────────────────────────────────────── */
function CardIllustration({ type }: { type: Project["illustration"] }) {
  const props = {
    className: "w-12 h-14",
    style: { color: "var(--color-mist)" } as React.CSSProperties,
  };
  switch (type) {
    case "ghost":   return <Ghost {...props} />;
    case "moon":    return <Moon {...props} />;
    case "cat":     return <Cat {...props} />;
    case "pumpkin": return <Pumpkin {...props} />;
  }
}

/* ─── Project card ─────────────────────────────────────────────────────────── */
function ProjectCard({
  project,
  onOpen,
}: {
  project: Project;
  onOpen: (p: Project) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const illusRef = useRef<HTMLDivElement>(null);
  const arrowRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const card = cardRef.current;
    const illus = illusRef.current;
    const arrow = arrowRef.current;
    if (!card || !illus || !arrow) return;

    const enterHandler = () => {
      setHovered(true);
      gsap.to(illus, { opacity: 0.9, scale: 1.06, duration: 0.35, ease: "power2.out" });
      gsap.to(arrow, { x: 6, color: "var(--color-pumpkin)", duration: 0.25, ease: "power2.out" });
      gsap.to(card, { "--card-border": "var(--color-pumpkin)", duration: 0.3 });
    };
    const leaveHandler = () => {
      setHovered(false);
      gsap.to(illus, { opacity: 0.18, scale: 1, duration: 0.4, ease: "power2.out" });
      gsap.to(arrow, { x: 0, color: "var(--color-mist)", duration: 0.3, ease: "power2.out" });
    };

    card.addEventListener("mouseenter", enterHandler);
    card.addEventListener("mouseleave", leaveHandler);
    return () => {
      card.removeEventListener("mouseenter", enterHandler);
      card.removeEventListener("mouseleave", leaveHandler);
    };
  }, []);

  return (
    <article
      ref={cardRef}
      className="relative flex flex-col cursor-pointer border"
      style={{
        padding: "2.5rem 2.5rem 3rem",
        borderColor: hovered ? "var(--color-pumpkin)" : "var(--color-rule)",
        backgroundColor: hovered ? "rgba(200,168,104,0.05)" : "transparent",
        transition: "border-color 0.3s, background-color 0.3s",
      }}
      onClick={() => onOpen(project)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen(project);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View case study: ${project.name}`}
    >
      {/* Corner brackets */}
      <div
        className="absolute top-0 left-0 w-4 h-4 pointer-events-none"
        style={{
          borderTop: `2px solid ${hovered ? "var(--color-pumpkin)" : "var(--color-rule)"}`,
          borderLeft: `2px solid ${hovered ? "var(--color-pumpkin)" : "var(--color-rule)"}`,
          transition: "border-color 0.3s",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 right-0 w-4 h-4 pointer-events-none"
        style={{
          borderBottom: `2px solid ${hovered ? "var(--color-pumpkin)" : "var(--color-rule)"}`,
          borderRight: `2px solid ${hovered ? "var(--color-pumpkin)" : "var(--color-rule)"}`,
          transition: "border-color 0.3s",
        }}
        aria-hidden="true"
      />

      {/* Top row: year/role + illustration */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: "var(--color-pumpkin)" }}
          />
          <span
            className="text-xs font-medium tracking-widest uppercase"
            style={{ color: "var(--color-ash)", letterSpacing: "0.16em", fontFamily: "var(--font-sans)" }}
          >
            {project.year} · {project.role}
          </span>
        </div>
        <div ref={illusRef} style={{ opacity: 0.18 }} aria-hidden="true">
          <CardIllustration type={project.illustration} />
        </div>
      </div>

      {/* Project name */}
      <h3
        className="font-display leading-none mb-4"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(2.2rem, 4.5vw, 3.2rem)",
          color: "var(--color-ink)",
          letterSpacing: "-0.02em",
        }}
      >
        {project.name}
      </h3>

      {/* Tagline */}
      <p
        className="text-sm leading-relaxed flex-1"
        style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)", lineHeight: "1.75" }}
      >
        {project.tagline}
      </p>

      {/* Ornament divider */}
      <div className="my-6 ornament-line" />

      {/* Stack + arrow */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {project.stack.slice(0, 3).map((tech) => (
            <span
              key={tech}
              className="text-xs px-2.5 py-1 border"
              style={{ borderColor: "var(--color-rule)", color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}
            >
              {tech}
            </span>
          ))}
          {project.stack.length > 3 && (
            <span className="text-xs px-2.5 py-1" style={{ color: "var(--color-mist)", fontFamily: "var(--font-sans)" }}>
              +{project.stack.length - 3}
            </span>
          )}
        </div>
        <span
          ref={arrowRef}
          className="text-xl shrink-0"
          style={{ color: "var(--color-mist)", fontFamily: "var(--font-sans)" }}
          aria-hidden="true"
        >
          →
        </span>
      </div>
    </article>
  );
}

/* ─── Projects section ─────────────────────────────────────────────────────── */
export function Projects() {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const ctx = gsap.context(() => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (prefersReduced) return;

      // Section header
      if (headerRef.current?.children) {
        gsap.from(Array.from(headerRef.current.children), {
          opacity: 0,
          y: 36,
          stagger: 0.12,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: headerRef.current,
            start: "top 82%",
            once: true,
          },
        });
      }

      // Cards staggered cascade
      const cards = gridRef.current?.querySelectorAll("article");
      if (cards) {
        gsap.from(Array.from(cards), {
          opacity: 0,
          y: 60,
          stagger: { amount: 0.5, ease: "power1.out" },
          duration: 1.0,
          ease: "power3.out",
          scrollTrigger: {
            trigger: gridRef.current,
            start: "top 84%",
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <>
      <section
        ref={sectionRef}
        id="work"
        className="max-w-6xl mx-auto px-6 lg:px-16 py-28 lg:py-36"
      >
        <div ref={headerRef} className="mb-16 lg:mb-20">
          <div className="section-label mb-8">Selected Work</div>
          <h2
            className="font-display leading-none"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.8rem, 6vw, 4.8rem)",
              color: "var(--color-ink)",
              letterSpacing: "-0.025em",
            }}
          >
            Four quiet labors.
          </h2>
        </div>

        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} onOpen={setActiveProject} />
          ))}
        </div>
      </section>

      <CaseStudyModal project={activeProject} onClose={() => setActiveProject(null)} />
    </>
  );
}
