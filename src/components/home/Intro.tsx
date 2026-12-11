"use client";

import { useRef, type CSSProperties } from "react";
import { useScrollEntrance, type Rise } from "@/lib/motion/use-scroll-entrance";
import { useReadingPace } from "@/lib/motion/use-reading-pace";
import { useSeen } from "@/lib/motion/use-seen";
import { makeT, type Words } from "@/lib/copy/words";
import { crossedOut, underlined, type Marked } from "./pencil-edit";

const BUILDS = ["intro.builds.1", "intro.builds.2", "intro.builds.3", "intro.builds.4", "intro.builds.5"] as const;

const RISE: Rise = { y: 30, duration: 1, ease: "power2.out", pieces: ".intro-element", stagger: 0.2 };

export function Intro({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  const buildsRef = useRef<HTMLUListElement>(null);

  useScrollEntrance(sectionRef, contentRef, RISE);
  useSeen(buildsRef);
  useReadingPace(buildsRef);

  // a line with no words is left out, and the rest are numbered as shown
  const builds = BUILDS.map((slot) => t(slot)).filter(Boolean);
  // the card's lines: the set-up, the turn, and those that answer it; an
  // emptied line is left out
  const setup = t("intro.card.1");
  const turn = t("intro.card.2");
  const answers = [t("intro.card.3"), t("intro.card.4")].filter(Boolean);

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

      <div ref={contentRef} className="container relative z-10 w-full">
        {/* The label stands off its title as Selected Works' does (globals.css,
            .work-title): half a rem on a phone, a rem and a half from 768px */}
        <div className="space-y-2 md:space-y-6">
          <div className="section-label intro-element" data-enter="">
            {t("intro.label")}
          </div>

          <div className="intro-element" data-enter="">
            <div className="max-w-[100%] lg:max-w-[85%]">
              {/* the band's heading, as Selected Work's title is its band's */}
              <h2 className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ 
                color: "var(--color-ink)",
                fontWeight: 300,
                paddingBottom: "4rem"
              }}>
                {t("intro.title")}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
              {/* level with the card's top: the card is as tall as this
                  column, its words in its middle (globals.css, .intro-edit) */}
              <div className="intro-element flex flex-col gap-5" data-enter="">
                <p className="text-body text-lg lg:text-xl leading-relaxed">
                  {t("intro.body")}
                </p>
                <p className="text-body text-lg lg:text-xl leading-relaxed font-medium" style={{ color: "var(--color-ink)" }}>
                  {t("intro.builds.heading")}
                </p>
                {/* What Denot builds, read at a reading pace: each line
                    numbered in roman (drawn by CSS, so the words are the
                    list's only text), one line in full ink at a time and a
                    thread down the margin to it (use-reading-pace.ts;
                    globals.css, "What Denot builds"). */}
                <ul ref={buildsRef} className="builds">
                  {builds.map((words, i) => (
                    <li key={words} className="builds-item" style={{ "--i": i } as CSSProperties}>
                      <span className="builds-words">{words}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* The card, set as a pencil edit: the set-up line with the
                  words it quotes crossed out in pencil, the turn set large
                  and underlined in pencil from the thing it finds
                  (pencil-edit.ts), and the lines that answer it. Its
                  florals frame it, as tall as the list beside it
                  (globals.css, .intro-edit). */}
              <div className="content-block intro-edit intro-element" data-enter="">
                <p className="intro-setup">
                  <PencilMark line={setup} mark={crossedOut(setup)} className="intro-struck" />
                </p>
                {turn ? (
                  <p className="intro-turn">
                    <PencilMark line={turn} mark={underlined(turn)} className="pencil-underline" />
                  </p>
                ) : null}
                {answers.map((line) => (
                  <p key={line} className="intro-then">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A line with its marked words in a span of their own (a pencil stroke
 *  through or under them); the line as it is when nothing is marked. The
 *  words read the same either way: the stroke is drawn, not said. */
function PencilMark({ line, mark, className }: { line: string; mark: Marked | null; className: string }) {
  if (!mark) return <>{line}</>;
  return (
    <>
      {mark.before}
      <span className={className}>{mark.marked}</span>
      {mark.after}
    </>
  );
}
