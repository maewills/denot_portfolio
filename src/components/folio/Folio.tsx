"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "@/lib/browser/use-reduced-motion";

import { illustrationFor } from "@/lib/site/illustrations";
import { EVENTS, track } from "@/lib/analytics";
import { projectsWithWords } from "@/lib/copy/projects";
import { projectsById } from "@/lib/site/book";
import type { WorkShots } from "@/lib/site/shots";
import { fillIn } from "@/lib/copy/reader";
import { makeT, type Words } from "@/lib/copy/words";
import { BlankPage, PhonePage, ShotPage, StoryPage } from "./FolioPages";
import { onceInView } from "@/lib/motion/once-in-view";
import { PageLeaf } from "./PageLeaf";
import { type TurnMethod } from "./flip-math";
import { roman } from "@/components/work-parts/roman";
import { useFlip } from "./use-flip";
import styles from "./Folio.module.css";

const WORK_PATH = /^\/work\/([^/]+)/;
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
  const projects = useMemo(() => projectsWithWords(t, { list: projectsById(ids), shots }), [t, ids, shots]);
  const count = projects.length;
  const [index, setIndex] = useState(0);
  const reducedMotion = useReducedMotion();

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

  // Lift the first page's corner once, the first time the book is in view
  // (even when it is scrolled to as the page loads: once-in-view.ts).
  useEffect(() => {
    const el = book.current;
    if (!el) return;
    let timer = 0;
    const stop = onceInView(el, 0.6, () => {
      timer = window.setTimeout(peek, 700);
    });
    return () => {
      stop();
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
          {/* The story pages again, out of sight and unheard: the book is as
              tall as the one with the most words needs, in CSS alone
              (Folio.module.css, .sizer). Hidden pages hold no link or
              button, so nothing here takes the keyboard; `inert` is kept
              for the page in the air (PageLeaf). */}
          <div className={styles.sizer} aria-hidden="true">
            {projects.map((project, i) => (
              <StoryPage key={project.id} {...page(i)} interactive={false} />
            ))}
          </div>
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
            className={`${styles.arrow} ${styles.prev}`}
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
                  {/* Named by its numeral, as it reads on the screen, and then the work (WCAG 2.5.3) */}
                  <button
                    type="button"
                    className={styles.num}
                    aria-current={i === index ? "true" : undefined}
                    onClick={() => goTo(i)}
                  >
                    {roman(i + 1)}
                    <span className={styles.sr}> {project.name}</span>
                  </button>
                </li>
              ))}
            </ol>
            <p className={`${styles.hint} ${styles.hintSpread}`}>{t("book.hint.spread")}</p>
            <p className={`${styles.hint} ${styles.hintLeaf}`}>{t("book.hint.leaf")}</p>
          </div>
          <button
            type="button"
            className={`${styles.arrow} ${styles.next}`}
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

        {/* Every character is fetched up front, so a page never turns to a blank one;
            low, so none is asked for in the page's head ahead of its styles and
            scripts, nor before the pictures on screen. */}
        <div className={styles.preload} aria-hidden="true">
          {projects.map((project) => {
            const art = illustrationFor(project);
            return (
              <Image
                key={project.id}
                src={art.src}
                width={art.width}
                height={art.height}
                alt=""
                sizes="(min-width: 900px) 22vw, 48vw"
                loading="eager"
                fetchPriority="low"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
