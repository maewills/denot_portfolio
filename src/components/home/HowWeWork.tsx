"use client";

import { useRef } from "react";
import { useScrollEntrance, type Rise } from "@/lib/motion/use-scroll-entrance";
import Link from "next/link";
import { makeT, type Words } from "@/lib/copy/words";
import { LibraryCard } from "@/components/home/LibraryCard";
import { Decorations } from "@/components/season/Decorations";
import { ABOUT_LANDSCAPE } from "@/lib/season/scene/scenery";

const RISE: Rise = { y: 40, duration: 1.2, ease: "power3.out" };

export function HowWeWork({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useScrollEntrance(sectionRef, contentRef, RISE);

  // the paragraphs, in the groups the section sets them in
  const lead = t("about.body.1");
  const aside = t("about.body.2");
  const traits = [t("about.body.3"), t("about.body.4"), t("about.body.5")].filter(Boolean);
  const maker = t("about.body.6");
  const craft = t("about.body.7");
  const closing = t("about.body.8");

  return (
    <section
      ref={sectionRef}
      id="about"
      data-entrance="desktop"
      className="section season-band"
    >
      {/* The picture, fixed to the screen and clipped to the band, so the band
          is a window onto a still landscape (seasons.css, "How we work" band).
          A season regrades it; Festive pieces sit in its trees, under the words. */}
      <div className="season-band-layer" aria-hidden="true">
        <div className="season-band-bg" />
        <Decorations land={ABOUT_LANDSCAPE} id="about-scene" fixed />
      </div>
      <div className="container container-tight content-left season-band-content">
        <div ref={contentRef} data-enter="" style={{ position: "relative" }}>
          {/* The ownership stamp: the one stamp on this screen */}
          <p className="stamp stamp-box stamp-purple stamp-owner about-stamp" aria-hidden="true">
            {t("ex.stamp.1")}
            <br />
            {t("ex.stamp.2")}
            <br />
            {t("ex.stamp.3")}
          </p>

          {/* The label stands off its title as Selected Works' does (globals.css, .work-title) */}
          <div className="section-label mb-2 md:mb-6">
            {t("about.label")}
          </div>

          {/* the band's heading, as Selected Work's title is its band's */}
          <h2 className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ color: "var(--color-ink)", fontWeight: 300, paddingBottom: "4rem" }}>
            {t("about.title")}
          </h2>

          {/* The words: a paragraph with no words (an emptied or unticked
              Site Copy row, src/lib/copy/site-copy.ts HIDEABLE) is left out,
              so nothing leaves a gap. Each paragraph stands a line's space
              from the next, whichever are there (globals.css, .about-copy). */}
          <div className="about-copy">
            {lead && (
              <p className="text-body text-lg lg:text-xl leading-relaxed font-medium">
                {lead}
              </p>
            )}
            {aside && (
              <p className="text-body text-lg lg:text-xl leading-relaxed italic">
                {aside}
              </p>
            )}
            {traits.map((line, i) => (
              <p key={i} className="text-body text-lg lg:text-xl leading-relaxed font-light">
                {line}
              </p>
            ))}

            <p className="pull-quote sprig-quote">
              {t("about.pullquote")}
            </p>

            {maker && (
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                {maker}
              </p>
            )}
            {craft && (
              <p className="text-body text-lg lg:text-xl leading-relaxed font-medium">
                {craft}
              </p>
            )}
            {closing && (
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                {closing}
              </p>
            )}

            <p className="about-more">
              <Link href="/about" className="pg-more-link pencil-arrow"><span className="pencil-underline">{t("about.more")}</span></Link>
            </p>

            {/* The library card: where to write to */}
            <div className="about-card">
              <LibraryCard words={words} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
