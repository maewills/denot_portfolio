"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { projects } from "@/data/projects";
import { Project } from "@/types";
import { CaseStudyModal } from "./CaseStudyModal";
import { Ghost } from "./illustrations/Ghost";
import { Moon } from "./illustrations/Moon";
import { Cat } from "./illustrations/Cat";
import { Pumpkin } from "./illustrations/Pumpkin";

function CardIllustration({ type }: { type: Project["illustration"] }) {
  const props = {
    className: "w-10 h-12",
    style: { color: "var(--color-mist)" } as React.CSSProperties,
  };
  switch (type) {
    case "ghost":
      return <Ghost {...props} />;
    case "moon":
      return <Moon {...props} />;
    case "cat":
      return <Cat {...props} />;
    case "pumpkin":
      return <Pumpkin {...props} />;
  }
}

function ProjectCard({
  project,
  index,
  onOpen,
}: {
  project: Project;
  index: number;
  onOpen: (p: Project) => void;
}) {
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  return (
    <motion.article
      initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{
        duration: 0.7,
        delay: index * 0.1,
        ease: "easeOut",
      }}
      className="relative flex flex-col border cursor-pointer group transition-all duration-400"
      style={{
        borderColor: hovered ? "var(--color-charcoal)" : "var(--color-rule)",
        backgroundColor: hovered
          ? "var(--color-paper-dark)"
          : "transparent",
        padding: "2rem 2rem 2.5rem",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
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
      {/* Seal dot + year */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2">
          <span className="seal-dot" />
          <span
            className="text-xs font-medium tracking-widest uppercase"
            style={{ color: "var(--color-ash)", letterSpacing: "0.14em" }}
          >
            {project.year}
          </span>
        </div>
        {/* Illustration — appears on hover */}
        <motion.div
          animate={{ opacity: hovered ? 1 : 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.25 }}
          aria-hidden="true"
        >
          <CardIllustration type={project.illustration} />
        </motion.div>
      </div>

      {/* Project name */}
      <h3
        className="font-display mb-2 leading-tight"
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(1.8rem, 4vw, 2.6rem)",
          color: "var(--color-ink)",
          letterSpacing: "0.01em",
        }}
      >
        {project.name}
      </h3>

      {/* Tagline */}
      <p
        className="text-sm leading-relaxed mb-8 flex-1"
        style={{
          color: "var(--color-charcoal)",
          fontFamily: "var(--font-sans)",
          lineHeight: "1.7",
        }}
      >
        {project.tagline}
      </p>

      {/* Role */}
      <p
        className="text-xs font-medium mb-5"
        style={{
          color: "var(--color-ash)",
          fontFamily: "var(--font-sans)",
        }}
      >
        {project.role}
      </p>

      {/* Stack tags */}
      <div className="flex flex-wrap gap-2 mb-8">
        {project.stack.slice(0, 3).map((tech) => (
          <span
            key={tech}
            className="text-xs px-2.5 py-1 border"
            style={{
              borderColor: "var(--color-rule)",
              color: "var(--color-ash)",
              fontFamily: "var(--font-sans)",
            }}
          >
            {tech}
          </span>
        ))}
        {project.stack.length > 3 && (
          <span
            className="text-xs px-2.5 py-1"
            style={{
              color: "var(--color-mist)",
              fontFamily: "var(--font-sans)",
            }}
          >
            +{project.stack.length - 3}
          </span>
        )}
      </div>

      {/* CTA — appears on hover */}
      <motion.div
        animate={{ opacity: hovered ? 1 : 0, y: hovered ? 0 : 4 }}
        transition={{ duration: reducedMotion ? 0.01 : 0.25 }}
        className="flex items-center gap-2 text-sm font-medium"
        style={{ color: "var(--color-ink)", fontFamily: "var(--font-sans)" }}
        aria-hidden="true"
      >
        <span>View Case Study</span>
        <span>→</span>
      </motion.div>
    </motion.article>
  );
}

export function Projects() {
  const reducedMotion = useReducedMotion();
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  return (
    <>
      <section
        id="work"
        className="max-w-6xl mx-auto px-6 lg:px-12 py-28 lg:py-36"
      >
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
              Selected Work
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
            Four quiet labors.
          </h2>
        </motion.div>

        {/* Project grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project, i) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={i}
              onOpen={setActiveProject}
            />
          ))}
        </div>
      </section>

      {/* Modal */}
      <CaseStudyModal
        project={activeProject}
        onClose={() => setActiveProject(null)}
      />
    </>
  );
}
