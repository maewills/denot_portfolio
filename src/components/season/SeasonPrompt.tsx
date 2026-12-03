"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EVENTS, readConsent, track } from "@/lib/analytics";
import { CONSENT_CLOSED_EVENT } from "@/lib/analytics/consent";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { seasonOutside, type Season } from "@/lib/season/season";
import { setFestive, setSeason, useFestive, useSeason } from "@/lib/season/store";
import { markAsked, wasAsked } from "@/lib/season/storage";
import { Switch } from "./SeasonControls";

/** The hero's night-to-day opening has finished by now (Hero.tsx: 5.5 s). */
export const PROMPT_AFTER_MS = 5600;

const PICKER = '[data-season-controls="nav"] .season-picker';

/**
 * The opening bookmark. Once per browser, on the home page, after autumn's
 * opening has played and the cookie banner is out of the way: a leaf flies
 * to the season picker, the picker pulses, and a paper bookmark unrolls
 * from the top of the page with two questions, "Update season?" and "Get
 * festive?". Its ribbon is sewn in at the top edge and runs behind the
 * picker, which holds it like a clasp; the sheet hangs below the nav. It is
 * printed like the rest of the site: its floral corners and swash, its
 * switches, its bookplate button.
 *
 * It is not a modal: the page stays usable, and Done, Escape or a click
 * anywhere else puts it away for good. With reduced motion it simply appears.
 */
export function SeasonPrompt({ words }: { words: Words }) {
  const t = makeT(words);
  const season = useSeason();
  const festive = useFestive();
  const [open, setOpen] = useState(false);
  const [outside, setOutside] = useState<Season>("autumn");
  const [right, setRight] = useState(12);
  const [drop, setDrop] = useState(64);
  const cardRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLImageElement>(null);

  // Wait for the opening, then for the cookie banner, then send the leaf.
  useEffect(() => {
    if (wasAsked()) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    const timers: number[] = [];

    const show = () => {
      if (cancelled || wasAsked()) return;
      const picker = document.querySelector<HTMLElement>(PICKER);
      const rect = picker?.getBoundingClientRect();
      const visible = !!rect && rect.width > 0;
      // Under the picker; on a phone the picker is in the menu, so under the nav's right edge.
      setRight(visible ? Math.max(8, window.innerWidth - (rect.left + rect.width / 2) - 118) : 12);
      // The ribbon is sewn in at the top of the page; the sheet hangs just below the nav bar.
      setDrop(document.querySelector("nav")?.offsetHeight ?? 64);
      setOutside(seasonOutside());
      const reveal = () => {
        if (cancelled) return;
        setOpen(true);
        track(EVENTS.seasonPromptShown, { outside: seasonOutside() });
      };
      const leaf = leafRef.current;
      if (reduced || !visible || !leaf || typeof leaf.animate !== "function") return reveal();

      const endX = rect.left + rect.width / 2 - 23;
      const endY = rect.top + rect.height / 2 - 23;
      const startX = window.innerWidth * 0.22;
      const startY = window.innerHeight * 0.78;
      const flight = leaf.animate(
        [
          { transform: `translate(${startX}px,${startY}px) rotate(0deg) scale(1.3)`, opacity: 0 },
          { transform: `translate(${startX + (endX - startX) * 0.35}px,${startY - 60}px) rotate(140deg) scale(1.3)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${startX + (endX - startX) * 0.7}px,${endY + 190}px) rotate(300deg) scale(1.1)`, opacity: 1, offset: 0.65 },
          { transform: `translate(${endX}px,${endY}px) rotate(520deg) scale(.5)`, opacity: 0 },
        ],
        { duration: 1900, easing: "cubic-bezier(.45,.05,.3,1)" },
      );
      flight.onfinish = () => {
        picker?.classList.add("season-ping");
        timers.push(window.setTimeout(reveal, 450));
        timers.push(window.setTimeout(() => picker?.classList.remove("season-ping"), 2400));
      };
    };

    const afterOpening = () => {
      if (readConsent() !== "unset") return show();
      // The cookie banner is up: wait until it has been answered.
      const onClosed = () => timers.push(window.setTimeout(show, 900));
      window.addEventListener(CONSENT_CLOSED_EVENT, onClosed, { once: true });
      cleanups.push(() => window.removeEventListener(CONSENT_CLOSED_EVENT, onClosed));
    };
    const cleanups: (() => void)[] = [];
    timers.push(window.setTimeout(afterOpening, reduced ? 1200 : PROMPT_AFTER_MS));

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      cleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  const close = useCallback(() => {
    markAsked();
    setOpen(false);
    document.querySelector<HTMLElement>(`${PICKER} input:checked`)?.focus({ preventScroll: true });
  }, []);

  // Unroll behind a paper roll, then settle with a small swing.
  useEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    const body = bodyRef.current;
    const roll = rollRef.current;
    if (!card || !body || !roll) return;
    // Take focus only if the visitor is not already somewhere else. The
    // bookmark itself takes it, so a screen reader reads it out and Tab goes
    // on to its first switch, with no ring drawn round a switch nobody chose.
    if (document.activeElement === document.body) card.focus({ preventScroll: true });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof card.animate !== "function") return;
    const ease = "cubic-bezier(.33,.7,.25,1)";
    const height = card.offsetHeight;
    const runs = [
      body.animate([{ clipPath: "inset(0 -40px 100% -40px)" }, { clipPath: "inset(0 -40px -40px -40px)" }], { duration: 1100, easing: ease }),
      roll.animate(
        [
          { transform: "translateY(0) scaleY(1.5)", opacity: 1 },
          { opacity: 1, offset: 0.85 },
          { transform: `translateY(${height}px) scaleY(.2)`, opacity: 0 },
        ],
        { duration: 1100, easing: ease },
      ),
      card.animate(
        [{ transform: "rotate(0)" }, { transform: "rotate(2.2deg)" }, { transform: "rotate(-1.4deg)" }, { transform: "rotate(.6deg)" }, { transform: "rotate(0)" }],
        { duration: 1600, delay: 1050, easing: "ease-in-out" },
      ),
    ];
    return () => runs.forEach((run) => run.cancel());
  }, [open]);

  // Escape and a click anywhere else put it away.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (cardRef.current?.contains(target)) return;
      if ((target as Element).closest?.("[data-season-controls]")) return; // the picker itself is not "elsewhere"
      close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, close]);

  const inSeason = outside === "autumn";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- one of the falling leaves, already loaded */}
      <img ref={leafRef} className="season-guide" src="/leaf 3.png" alt="" aria-hidden="true" loading="lazy" />
      {open && (
        <div
          ref={cardRef}
          className="season-bookmark"
          role="dialog"
          aria-labelledby="season-bookmark-title"
          tabIndex={-1}
          style={{ right, "--bm-drop": `${drop}px` } as React.CSSProperties}
        >
          <div ref={bodyRef} className="bm-body">
            {/* Sewn in at the top edge of the page, like a book's ribbon at its
                headband; it runs behind the season picker, its clasp. */}
            <i className="bm-headband" aria-hidden="true" />
            <div className="bm-ribbon" aria-hidden="true" />
            {/* One sheet of paper, printed: the site's corner sprigs and swash in
                pumpkin, a double rule round it, its switches and its bookplate button. */}
            <div className="bm-paper">
              <i className="bm-corner bm-corner-tl" aria-hidden="true" />
              <i className="bm-corner bm-corner-tr" aria-hidden="true" />
              <i className="bm-corner bm-corner-br" aria-hidden="true" />
              <i className="bm-corner bm-corner-bl" aria-hidden="true" />
              <p id="season-bookmark-title" className="bm-motto">
                {t("nav.season.prompt.motto.1")}
                <br />
                {t("nav.season.prompt.motto.2")}
                <br />
                {t("nav.season.prompt.motto.3")}
                <br />
                {t("nav.season.prompt.motto.4")}
              </p>
              <span className="orn-flourish bm-flourish" aria-hidden="true" />
              <p className="bm-label">
                <span className="orn-fleuron" aria-hidden="true" />
                {t("nav.season.prompt.tag")}
                <span className="orn-fleuron orn-fleuron-flip" aria-hidden="true" />
              </p>
              <div className="bm-row">
                <span>
                  <b>{t("nav.season.prompt.update")}</b>
                  <small>
                    {inSeason
                      ? t("nav.season.prompt.update.inSeason")
                      : fillIn(t("nav.season.prompt.update.switch"), { season: t(`nav.season.${outside}`).toLowerCase() })}
                  </small>
                </span>
                {inSeason ? (
                  <button type="button" role="switch" aria-checked="true" aria-label={t("nav.season.prompt.update.label")} className="season-switch" disabled>
                    <i aria-hidden="true" />
                  </button>
                ) : (
                  <Switch on={season === outside} label={t("nav.season.prompt.update.label")} onChange={(on) => setSeason(on ? outside : "autumn", "prompt")} />
                )}
              </div>
              <div className="bm-row">
                <span>
                  <b>{t("nav.season.prompt.festive")}</b>
                  <small>{t(`nav.season.festive.${season}`)}</small>
                </span>
                <Switch on={festive} label={t("nav.season.prompt.festive.label")} onChange={(on) => setFestive(on, "prompt")} />
              </div>
              <button type="button" className="btn btn-primary btn-small bm-done" onClick={close}>
                {t("nav.season.prompt.done")}
              </button>
            </div>
          </div>
          <div ref={rollRef} className="bm-roll" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
