"use client";

import { useRef, type ReactNode } from "react";
import Image from "next/image";
import { makeT, type T, type Words } from "@/lib/copy/words";
import { fillIn } from "@/lib/copy/reader";
import styles from "./BeforeAfterSlider.module.css";
import { useSlideEdge } from "./use-slide-edge";
import { useWordsEnd } from "./use-words-end";

/** One of the great words shouted over the "before" world, a line of its own. */
function BeforeWord({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`text-display font-black leading-none ${styles.word} ${className}`}>{children}</span>;
}

/**
 * The six words shouted over the "before" world: one line of words, a word
 * or two to a line, so a screen reader reads them as the sentence they are
 * and not six paragraphs. The page draws them a second time, as a ghost of
 * themselves, in the same place: so the letters show through the page's
 * paper while the page keeps its own colour.
 */
function Shout({ t }: { t: T }) {
  return (
    <p className={`text-left ${styles.shout}`}>
      <BeforeWord className={styles.word1}>{t("xd.before.1")}</BeforeWord>{" "}
      <BeforeWord className={styles.word2}>{t("xd.before.2")}</BeforeWord>{" "}
      <BeforeWord className={styles.word3}>{t("xd.before.3")}</BeforeWord>{" "}
      <BeforeWord className={styles.closingWord}>{t("xd.before.4")}</BeforeWord>{" "}
      <BeforeWord className={styles.closingWord}>{t("xd.before.5")}</BeforeWord>{" "}
      <BeforeWord className={styles.closingWord}>{t("xd.before.6")}</BeforeWord>
    </p>
  );
}

/**
 * Experience design: a world of shouted words before, and the paper page
 * after, whose edge the visitor moves (use-slide-edge.ts). Its look is in
 * BeforeAfterSlider.module.css.
 */
export function BeforeAfterSlider({ words }: { words: Words }) {
  const t = makeT(words);
  // what a screen reader says of the edge: "70% page, 30% world beneath"
  const valueText = (page: number) => fillIn(t("xd.handle.value"), { page, world: 100 - page });
  const { wrapRef, afterRef, draggerRef, areaRef, dragging } = useSlideEdge(valueText);
  const sectionRef = useRef<HTMLElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  useWordsEnd(afterRef, wordsRef, sectionRef);
  const line = `text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed ${styles.line}`;

  return (
    <section ref={sectionRef} id="experience-design" className={styles.section}>
      <div className={styles.stage}>
        <div className={`before-after-outer ${styles.outer}`}>
          <div ref={wrapRef} className={`before-after-wrap ${styles.wrap}`}>
            {/* The control: the whole slider, above everything */}
            <div
              ref={areaRef}
              className={`draggable-area ${styles.area}`}
              data-dragging={dragging ? "" : undefined}
              role="slider"
              tabIndex={0}
              aria-label={t("xd.handle.alt")}
              aria-orientation="horizontal"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={70}
              aria-valuetext={valueText(70)}
            />

            {/* The sign at the page's edge: a painted wooden arrow, lettered "Slide" */}
            <div ref={draggerRef} className={`dragger ${styles.dragger}`}>
              <div className="slide-sign" aria-hidden="true">
                {/* Fetched up front but low: the slider is far down the page, and a picture
                    neither lazy nor low goes in the page's head ahead of its scripts. */}
                {/* eslint-disable-next-line @next/next/no-img-element -- a small painted sign, drawn at its own size */}
                <img src="/slider/sign.webp" alt="" width={300} height={200} draggable={false} fetchPriority="low" />
                <span>{t("xd.handle.sign")}</span>
              </div>
            </div>

            {/* The world before */}
            <div className={`img-wrap is-before ${styles.before}`}>
              <Shout t={t} />
            </div>

            {/* The cat, between the world and the page */}
            <div className={styles.cat}>
              <Image src="/slider/cat.webp" alt={t("xd.cat.alt")} fill sizes="(max-width: 767px) 380px, 1152px" />
            </div>

            {/* The page after, cut at its edge: the season's own colour, a
                little brighter under the words and easing into the colour
                towards the edge, the whole height of the page. */}
            <div ref={afterRef} className={`img-wrap is-after ${styles.after}`}>
              {/* The world's words, seen through the page: faint under its
                  words, stronger towards its edge */}
              <div className={`xd-ghost ${styles.before} ${styles.ghost}`} aria-hidden="true">
                <Shout t={t} />
              </div>

              <span className={`orn-corner orn-corner-tl ${styles.corner}`} aria-hidden="true" />

              {/* The words, centred above the ground: where they end and how
                  tall they are is measured (use-words-end.ts). Summer's glow
                  over the foot keeps clear of them (GroundGlow.tsx). */}
              <div ref={wordsRef} className={`xd-words ${styles.words}`} data-ground-clear="">
                <div className={`text-left relative ${styles.column}`}>
                  <div className={styles.stack}>
                    <div className={styles.label}>
                      <span className="orn-fleuron" aria-hidden="true" />
                      <span>{t("xd.label")}</span>
                    </div>

                    {/* the band's heading: "Denot Builds", its kicker over its title */}
                    <h2 className={styles.heading}>
                      <span className={`text-caption tracking-widest uppercase ${styles.kicker}`}>{t("xd.kicker")}</span>{" "}
                      <span className={`text-display text-4xl sm:text-6xl lg:text-8xl font-black ${styles.title}`}>{t("xd.title")}</span>
                    </h2>

                    <p className={line}>{t("xd.lead")}</p>

                    <div className={styles.rules}>
                      <span className={`orn-flourish ${styles.flourish} ${styles.flourishAbove}`} aria-hidden="true" />
                      <div className={styles.ifs}>
                        {/* as many of the three as have words (a Page row's body may give fewer) */}
                        {(["xd.if.1", "xd.if.2", "xd.if.3"] as const).map((k) =>
                          t(k) ? (
                            <p key={k} className={line}>
                              {t(k)}
                            </p>
                          ) : null,
                        )}
                      </div>
                    </div>

                    <p className={line}>{t("xd.closing")}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* The leaf pile over it is drawn by Footer.tsx */}
    </section>
  );
}
