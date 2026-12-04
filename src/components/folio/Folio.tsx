"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "framer-motion";

import { illustrationFor } from "@/data/illustrations";
import { EVENTS, track } from "@/lib/analytics";
import { projectsWithWords } from "@/lib/copy/projects";
import { projectsById } from "@/lib/site/book";
import type { WorkShots } from "@/lib/site/shots";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { BlankPage, PhonePage, ShotPage, StoryPage } from "./FolioPages";
import { PageLeaf } from "./PageLeaf";
import { roman, type TurnMethod } from "./flip-math";
import { useFlip } from "./useFlip";
import styles from "./Folio.module.css";

const WORK_PATH = /^\/work\/([^/]+)/;
/** The filter that prints a character on the page; Folio.module.css names it in .mascot. One book to a page. */
export const PRINT_FILTER = "folio-print";

/**
 * Selected Work as an open book that fills the section. Each work is a
 * spread (one page on a phone), and moving between works turns a page:
 * click or tap a page, drag it, use the arrow keys, or the controls beneath.
 *
 * Its words are Site Copy slots (`book.`), and each project's are
 * `book.project.<id>.`, handed in by the home page. Which case studies it
 * holds, and in what order, is set in Notion (`ids`, src/lib/site/book.ts);
 * without them it holds every one, as the data file has them. So can their
 * pictures be (`shots`, src/lib/site/shots.ts).
 */
export function Folio({ words, ids, shots }: { words: Words; ids?: readonly string[]; shots?: WorkShots }) {
  const t = useMemo(() => makeT(words), [words]);
  const projects = useMemo(() => projectsWithWords(t, projectsById(ids), shots), [t, ids, shots]);
  const count = projects.length;
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion() ?? false;

  // When a case study is open over the book (or stepped through from inside
  // it), rest the book on that work, so closing the study returns to it.
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (pathname !== seenPath) {
    setSeenPath(pathname);
    const id = WORK_PATH.exec(pathname ?? "")?.[1];
    const routed = projects.findIndex((project) => project.id === id);
    if (routed >= 0 && routed !== index) setIndex(routed);
  }

  const onTurned = useCallback(
    (to: number, method: TurnMethod) => {
      track(EVENTS.workPageTurned, { project: projects[to].name, project_index: to, method });
    },
    [projects]
  );

  const { book, staged, leaf, turn, goTo, peek, bookHandlers } = useFlip({
    count,
    index,
    setIndex,
    reducedMotion,
    onTurned,
  });

  // Lift the first page's corner once, the first time the book is in view.
  useEffect(() => {
    const el = book.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let timer = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        observer.disconnect();
        timer = window.setTimeout(peek, 700);
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [book, peek]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") turn(1, "key");
    else if (event.key === "ArrowLeft") turn(-1, "key");
    else if (event.key === "Home") goTo(0, "key");
    else if (event.key === "End") goTo(count - 1, "key");
    else return;
    event.preventDefault();
  };

  // While a page is in the air, the pages beneath it are the ones it leaves
  // behind (left) and uncovers (right).
  const left = staged ? staged.a : index;
  const right = staged ? staged.a + 1 : index;
  const resting = !staged;
  const page = (i: number) => ({ project: projects[i], index: i, count, next: projects[i + 1], t });
  const position = (i: number) => fillIn(t("book.position"), { name: projects[i].name, n: i + 1, count });
  const onNext = () => turn(1, "catchword");

  return (
    <div className={styles.stage}>
      <div
        className={styles.folio}
        role="region"
        aria-roledescription={t("book.role.carousel")}
        aria-label={t("book.label")}
        tabIndex={0}
        onKeyDown={onKeyDown}
        data-track-location="selected-works"
        data-folio-index={index}
      >
        <div ref={book} className={styles.book} {...bookHandlers}>
          <div className={`${styles.sheet} ${styles.sheetL}`}>
            <ShotPage {...page(left)} interactive={resting} />
          </div>
          <div
            className={`${styles.sheet} ${styles.sheetR}`}
            role="group"
            aria-roledescription={t("book.role.slide")}
            aria-label={position(right)}
          >
            <StoryPage {...page(right)} interactive={resting} onNext={onNext} />
          </div>
          <div
            className={`${styles.sheet} ${styles.sheetOne}`}
            role="group"
            aria-roledescription={t("book.role.slide")}
            aria-label={position(right)}
          >
            <PhonePage {...page(right)} interactive={resting} onNext={onNext} />
          </div>
          {staged && (
            <PageLeaf
              key={`${staged.a}:${staged.mode}:${staged.width}`}
              ref={leaf}
              mode={staged.mode}
              width={staged.width}
              start={staged.start}
              front={
                staged.mode === "spread" ? (
                  <StoryPage {...page(staged.a)} interactive={false} />
                ) : (
                  <PhonePage {...page(staged.a)} interactive={false} />
                )
              }
              back={staged.mode === "spread" ? <ShotPage {...page(staged.a + 1)} interactive={false} /> : <BlankPage />}
            />
          )}
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.arrow}
            aria-label={t("book.nav.prev")}
            disabled={index === 0}
            onClick={() => turn(-1, "nav")}
          >
            &larr;
          </button>
          <div className={styles.mid}>
            <ol className={styles.nums}>
              {projects.map((project, i) => (
                <li key={project.id}>
                  <button
                    type="button"
                    className={styles.num}
                    aria-label={project.name}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => goTo(i)}
                  >
                    {roman(i + 1)}
                  </button>
                </li>
              ))}
            </ol>
            <p className={`${styles.hint} ${styles.hintSpread}`}>{t("book.hint.spread")}</p>
            <p className={`${styles.hint} ${styles.hintLeaf}`}>{t("book.hint.leaf")}</p>
          </div>
          <button
            type="button"
            className={styles.arrow}
            aria-label={t("book.nav.next")}
            disabled={index === count - 1}
            onClick={() => turn(1, "nav")}
          >
            &rarr;
          </button>
        </div>

        <p className={styles.sr} aria-live="polite">
          {position(index)}
        </p>

        {/*
          The characters are printed on the page, not stuck on top of it: this
          multiplies each into the colour of the paper, so its white is the
          page's cream and it casts no shadow (Folio.module.css, .mascot). It
          stays whole where a character stands in front of a screenshot.
        */}
        <svg className={styles.defs} aria-hidden="true" focusable="false">
          <filter id={PRINT_FILTER} colorInterpolationFilters="sRGB">
            <feFlood className={styles.printPaper} result="paper" />
            <feBlend in="SourceGraphic" in2="paper" mode="multiply" result="printed" />
            <feComposite in="printed" in2="SourceAlpha" operator="in" />
          </filter>
        </svg>

        {/* Every character is fetched up front, so a page never turns to a blank one. */}
        <div className={styles.preload} aria-hidden="true">
          {projects.map((project) => {
            const art = illustrationFor(project);
            return art ? (
              <Image
                key={project.id}
                src={art.src}
                width={art.width}
                height={art.height}
                alt=""
                sizes="(min-width: 900px) 22vw, 48vw"
                loading="eager"
              />
            ) : null;
          })}
        </div>
      </div>
    </div>
  );
}
