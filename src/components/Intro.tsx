"use client";

import { useRef, type CSSProperties } from "react";
import { useScrollEntrance, type Rise } from "@/lib/motion/use-scroll-entrance";
import { useSeen } from "@/lib/motion/use-seen";
import { makeT, type Words } from "@/lib/copy/words";

const BUILDS = ["intro.builds.1", "intro.builds.2", "intro.builds.3", "intro.builds.4", "intro.builds.5"] as const;

const RISE: Rise = { y: 30, duration: 1, ease: "power2.out", pieces: ".intro-element", stagger: 0.2 };

export function Intro({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const buildsRef = useRef<HTMLUListElement>(null);

  useScrollEntrance(sectionRef, contentRef, RISE);
  useSeen(buildsRef);

  // a line with no words is left out, and the rest are numbered as shown
  const builds = BUILDS.map((slot) => t(slot)).filter(Boolean);

  return (
    <section
      ref={sectionRef}
      id="intro"
      data-entrance="desktop"
      className="section min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ 
        background: "linear-gradient(180deg, var(--k-e9d5a6) 0%, var(--k-eddca9) 100%)",
        paddingBottom: "1rem"
      }}
    >
      {/* No gradient overlay - seamless blend with Hero fade */}

      {/* Main content */}
      <div ref={contentRef} className="container relative z-10 w-full">
        <div className="space-y-12">
          {/* Section label */}
          <div className="section-label intro-element" data-enter="">
            {t("intro.label")}
          </div>

          {/* Main statement */}
          <div className="intro-element" data-enter="">
            <div className="max-w-[100%] lg:max-w-[85%] pb-16">
              <p className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ 
                color: "var(--color-ink)",
                fontWeight: 300,
                paddingBottom: "4rem"
              }}>
                {t("intro.title")}
              </p>
            </div>

            {/* Two-column layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
              {/* Left column - existing content */}
              <div className="intro-element space-y-6 pt-8" data-enter="">
                <p className="text-body text-lg lg:text-xl leading-relaxed">
                  {t("intro.body")}
                </p>
                <p className="text-body text-lg lg:text-xl leading-relaxed font-medium" style={{ color: "var(--color-ink)" }}>
                  {t("intro.builds.heading")}
                </p>
                {/* What Denot builds, as a book's list of plates: each line
                    numbered, ruled in pencil, a fleuron at its end. As the
                    list is reached its lines are set one after another: its
                    number (drawn by CSS, so the words are the list's only text), the words rising, the rule drawn under them and
                    the fleuron spun into place (globals.css, "What Denot
                    builds"). */}
                <ul ref={buildsRef} className="builds">
                  {builds.map((words, i) => (
                    <li key={words} className="builds-item" style={{ "--i": i } as CSSProperties}>
                      <span className="builds-words">{words}</span>
                      <span className="orn-bullet builds-mark" aria-hidden="true" />
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right column - new content block */}
              <div className="content-block intro-element" data-enter="" style={{ marginTop: "0" }}>
                <p className="text-body text-lg lg:text-xl leading-relaxed">
                  {t("intro.card.1")}
                </p>
                {t("intro.card.2") ? (
                  <p className="text-body text-lg lg:text-xl leading-relaxed mt-4">
                    {t("intro.card.2")}
                  </p>
                ) : null}
                {t("intro.card.3") ? (
                  <p className="text-body text-lg lg:text-xl leading-relaxed mt-4">
                    {t("intro.card.3")}
                  </p>
                ) : null}
                {t("intro.card.4") ? (
                  <p className="text-body text-lg lg:text-xl leading-relaxed mt-4">
                    {t("intro.card.4")}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
