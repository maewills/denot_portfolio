"use client";

import { useEffect, useRef } from "react";
import { gsap, SplitText } from "@/lib/gsap";
import { HauntedScene } from "./HauntedScene";
import { MoonMinimal } from "./MoonMinimal";
import { Handwritten, writingTimes } from "@/components/ornaments/Handwritten";
import { Bookplate } from "@/components/ornaments/Ornaments";
import { TitleFlight } from "@/components/home/TitleFlight";
import { makeT, type Words } from "@/lib/copy/words";
import { Decorations } from "@/components/season/Decorations";
import { HERO_LANDSCAPE } from "@/lib/season/scene/scenery";
import { entrancePlays } from "@/lib/motion/entrance";
import { logFor } from "@/lib/log/log";

/**
 * The home page's opening: a night that lifts off the landscape while the
 * words come in. GSAP writes the title letter by letter on a pointer screen;
 * a touch screen fades each part up with plain CSS transitions.
 */

/** When the pencilled name starts to be written, after the intro has cleared (ms). */
const FLYLEAF_AT = 3200;

/** On a touch screen, how long each part of the hero takes to fade up into place. */
const REVEAL_MS = 1000;

/**
 * On a touch screen, when each part starts to fade up (ms), in reading order.
 * The night holds 0.8s and takes 3s to lift (globals.css, .hero-overlay), so
 * the words start mid-fade and finish just after it clears.
 */
const REVEAL_AT = [2800, 3100, 3400, 3700, 4000, 4300];

/**
 * How far up from the hero's foot its night fades out once it starts to
 * lift (--night-foot, globals.css, which says the same for a touch screen):
 * ended square at the hero's foot, a page scrolled while the night was
 * lifting showed it as a hard line over the paper below. Whole while the
 * night holds, so it opens on the night a change of season fell to.
 */
export const NIGHT_FOOT = "40%";

/** If the opening has not finished by now (ms), everything is shown anyway. */
const SAFETY_MS = 8000;

type Part = HTMLElement | null;

/** Safari still reads the prefixed name. */
function unclip(el: HTMLElement) {
  el.style.clipPath = "none";
  (el.style as CSSStyleDeclaration & { webkitClipPath: string }).webkitClipPath = "none";
}

/** Everything is simply there: no opening, or one that failed or ran too long. */
function showAll(night: Part, parts: readonly Part[]) {
  if (night) {
    night.style.transition = "opacity 1.5s ease-out, --night-foot 1s ease-out";
    night.style.setProperty("--night-foot", NIGHT_FOOT);
    night.style.opacity = "0";
    night.style.pointerEvents = "none";
  }
  for (const el of parts) {
    if (!el) continue;
    el.style.opacity = "1";
    el.style.transform = "none";
    unclip(el);
  }
}

/**
 * The touch opening: each part fades up in turn. The night itself lifts by
 * the CSS animation on .hero-overlay, which a re-render of Hero cannot reset
 * the way it would an inline opacity. Returns how to stop it.
 */
function revealOnTouch(parts: readonly Part[]): () => void {
  for (const el of parts) {
    if (!el) continue;
    el.style.opacity = "0";
    el.style.transform = "translateY(16px)";
    unclip(el);
    el.style.transition = `opacity ${REVEAL_MS}ms ease-out, transform ${REVEAL_MS}ms ease-out`;
  }
  const timers = REVEAL_AT.flatMap((delay, i) => [
    setTimeout(() => {
      const el = parts[i];
      if (el) {
        el.style.opacity = "1";
        el.style.transform = "translateY(0)";
      }
    }, delay),
    // Revealed: the fade is the intro's alone. Left on, it would make the
    // title's flight (TitleFlight.tsx), which hides the heading and
    // clears the line above it as the page scrolls, trail a second behind.
    setTimeout(() => {
      const el = parts[i];
      if (el) {
        el.style.transition = "";
        el.style.transform = "";
      }
    }, delay + REVEAL_MS + 50),
  ]);
  return () => timers.forEach(clearTimeout);
}

export function Hero({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const landscapeRef = useRef<HTMLDivElement>(null);
  const hazeRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subheadRef = useRef<HTMLHeadingElement>(null);
  const preheadRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // In reading order, which is the order a touch screen brings them in.
    const parts = [
      preheadRef.current,
      headlineRef.current,
      subheadRef.current,
      bodyRef.current,
      ctasRef.current,
      scrollRef.current,
    ] as const;
    const show = () => showAll(overlayRef.current, parts);

    // The words wait, unseen from the first paint, for this opening to bring
    // them in (globals.css, "Entrances"), unless motion is unwelcome or
    // script came too late and CSS has shown them already. With reduced
    // motion the night is not drawn at all.
    if (!entrancePlays("motion", sectionRef.current)) {
      show();
      return;
    }
    if (window.matchMedia("(pointer: coarse)").matches) return revealOnTouch(parts);

    // GSAP too slow, or WebGL down on a Samsung: the words still arrive.
    const safetyTimer = setTimeout(show, SAFETY_MS);

    const playOpening = () => {
      const ctx = gsap.context(() => {
        try {
          gsap.set(overlayRef.current, { opacity: 1, "--night-foot": "0%" });
          gsap.set(preheadRef.current, { opacity: 0, clipPath: "inset(0 100% 0 0)" });
          gsap.set(subheadRef.current, { opacity: 0, y: 24 });
          gsap.set(bodyRef.current, { opacity: 0, y: 28 });
          gsap.set(ctasRef.current, { opacity: 0, y: 24 });
          gsap.set(scrollRef.current, { opacity: 0 });

          const split = new SplitText(headlineRef.current, {
            type: "chars,lines",
            charsClass: "split-char",
            linesClass: "overflow-hidden",
          });
          gsap.set(split.chars, { opacity: 0, y: "120%", rotateX: -80 });
          // the letters are hidden now, so the heading itself can stop waiting
          gsap.set(headlineRef.current, { opacity: 1 });

          const tl = gsap.timeline({
            defaults: { ease: "power3.out" },
            onComplete: () => clearTimeout(safetyTimer),
          });
          // the night lifts slowly; the prehead wipes in left to right; the
          // title's letters cascade up from below
          tl.to(overlayRef.current, { opacity: 0, duration: 5.5, ease: "power2.inOut" }, 0);
          // its foot fading out as it starts to lift, so no line shows where the hero ends
          tl.to(overlayRef.current, { "--night-foot": NIGHT_FOOT, duration: 2, ease: "power2.out" }, 0);
          tl.to(preheadRef.current, { opacity: 1, clipPath: "inset(0 0% 0 0)", duration: 0.9 }, 0.6);
          tl.to(
            split.chars,
            { opacity: 1, y: "0%", rotateX: 0, duration: 1.0, stagger: { amount: 0.7, ease: "power2.out" } },
            0.85
          );
          tl.to(subheadRef.current, { opacity: 1, y: 0, duration: 0.9 }, 1.6);
          tl.to(bodyRef.current, { opacity: 1, y: 0, duration: 0.9 }, 2.0);
          tl.to(ctasRef.current, { opacity: 1, y: 0, duration: 0.8 }, 2.3);
          tl.to(scrollRef.current, { opacity: 1, duration: 0.8, ease: "power2.inOut" }, 2.8);

          // The landscape and the haze over it fade out as the page scrolls on.
          const fadeOnScroll = (el: Part, start: string, end: string, scrub: number) => {
            if (!el) return;
            gsap.to(el, { opacity: 0, ease: "none", scrollTrigger: { trigger: sectionRef.current, start, end, scrub } });
          };
          fadeOnScroll(landscapeRef.current, "top top", "bottom 80%", 1.5);
          fadeOnScroll(hazeRef.current, "top 20%", "bottom 60%", 2);

          // The context reverts its own tweens and scroll triggers; the split is ours.
          return () => split.revert();
        } catch (err) {
          logFor("hero").warn("The opening failed, so its words are shown at once:", err);
          clearTimeout(safetyTimer);
          show();
        }
      }, sectionRef);
      return () => ctx.revert();
    };

    // SplitText measures the title, so it waits for the fonts (it failed on
    // Samsung without). A page left before they arrive never starts.
    let left = false;
    let revert: (() => void) | undefined;
    const start = () => {
      if (!left) revert = playOpening();
    };
    document.fonts.ready.then(start, start);

    return () => {
      left = true;
      clearTimeout(safetyTimer);
      revert?.();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero"
      // Opens on its own night: a change of season starts the page again (lib/season/store.ts).
      data-season-opening=""
      // Its words are unseen from the first paint until the opening brings them in
      data-entrance="motion"
      className="relative min-h-screen flex flex-col justify-center overflow-hidden hero-section"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* The landscape, graded for the season */}
      <div
        ref={landscapeRef}
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          top: "0%",
          bottom: "0%",
          backgroundImage: "url('/scenes/hero-landscape.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center 60%",
          filter: "var(--hero-grade)",
        }}
        aria-hidden="true"
      />

      {/* A haze of the same landscape over it, softly graded */}
      <div
        ref={hazeRef}
        className="absolute left-0 right-0 pointer-events-none"
        style={{
          top: "0%",
          bottom: "0%",
          backgroundImage: "url('/scenes/hero-landscape.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center 50%",
          filter: "var(--hero-grade-soft)",
          opacity: 0.2,
        }}
        aria-hidden="true"
      />

      {/* A warm paper wash, run on past the foot into the next section */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgb(var(--k-242-228-196) / 0.74) 0%, rgb(var(--k-232-212-160) / 0.68) 45%, rgb(var(--k-232-210-155) / 0.82) 85%, rgb(var(--k-242-228-196) / 0.4) 100%)",
          maskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 90%, transparent 100%)",
          bottom: "-30vh",
        }}
        aria-hidden="true"
      />

      {/* Festive: eyes, lights, blossom or fireflies in the trees (off by default) */}
      <Decorations land={HERO_LANDSCAPE} id="hero-scene" />

            <HauntedScene />

      {/* Dark cinematic overlay (fades out on load); its night is drawn in globals.css */}
      {/* On mobile: CSS .hero-overlay animation handles the fade (immune to
          React re-renders). On desktop: GSAP tweens opacity directly.
          No inline opacity here: React must not override JS/CSS values.  */}
      <div
        ref={overlayRef}
        className="absolute inset-0 pointer-events-none hero-overlay"
        style={{ zIndex: 10 }}
        aria-hidden="true"
      />

      {/* Moon: glowing PNG, behind hero text */}
      <MoonMinimal alt={t("hero.moon.alt")} />

      {/* Pencilled inside the cover by a previous owner */}
      <div className="flyleaf flyleaf-late" aria-hidden="true">
        {/* written in once the intro has cleared: the name, then the note under it */}
        <Handwritten text={t("ex.flyleaf.name")} className="hand" delay={FLYLEAF_AT} />
        <Handwritten text={t("ex.flyleaf.note")} className="hand" delay={FLYLEAF_AT + writingTimes(t("ex.flyleaf.name")).total + 250} />
      </div>

      <div className="relative container w-full" style={{ zIndex: 20 }}>

        <div
          ref={preheadRef}
          data-enter=""
          className="flex items-center gap-4 hero-prehead"
        >
          <span className="orn-fleuron" aria-hidden="true" />
          {/* A shade deeper than ash: the picture's leaves pass under it (WCAG 1.4.3) */}
          <p
            className="text-caption font-medium tracking-widest uppercase whitespace-nowrap"
            style={{ color: "var(--k-5e4426)", letterSpacing: "0.26em" }}
          >
            {t("hero.prehead")}
          </p>
          <span className="orn-fleuron orn-fleuron-flip" aria-hidden="true" />
        </div>

        <div className="lg:max-w-[80%]">
          <h1
            ref={headlineRef}
            data-hero-title
            data-enter=""
            className="text-display"
            style={{
              fontSize: "clamp(5rem, 12vw, 11rem)",
              letterSpacing: "-0.03em",
              lineHeight: 1,
              fontWeight: 400,
              color: "var(--color-ink)",
            }}
          >
            {t("hero.title")}
          </h1>
        </div>

        <h2
          ref={subheadRef}
          data-enter=""
          className="text-display"
          style={{
            fontSize: "clamp(2rem, 4vw, 3.2rem)",
            letterSpacing: "-0.03em",
            lineHeight: 1,
            fontWeight: 400,
            color: "var(--color-charcoal)",
          }}
        >
          {t("hero.subtitle")}
        </h2>

        <div className="flex items-start gap-12">
          <div className="container-content">
            <p
              ref={bodyRef}
              data-enter=""
              className="text-body text-lg lg:text-xl"
              style={{ lineHeight: "1.75" }}
            >
              {t("hero.body")}
            </p>

            <div ref={ctasRef} data-enter="" data-track-location="hero" className="flex flex-wrap gap-4" style={{ paddingTop: "2rem", paddingBottom: "2rem" }}>
              <a
                href="/portfolio"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-large"
              >
                {t("hero.cta.portfolio")}
              </a>
              <a
                href="mailto:hello@denot.app"
                className="btn btn-secondary btn-large btn-arrow"
              >
                {t("hero.cta.hello")}
              </a>
            </div>

            {/* The bookplate: the one stamp on this screen */}
            <div className="hero-bookplate hero-late">
              <Bookplate top={t("ex.bookplate.top")} bottom={t("ex.bookplate.bottom")} />
            </div>
          </div>
        </div>
      </div>

      {/* On the first scroll the title travels up into the nav and becomes the logo */}
      <TitleFlight text={t("hero.title")} />

      <div
        ref={scrollRef}
        data-enter=""
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        style={{ zIndex: 20 }}
        aria-hidden="true"
      >
        {/* Unheard (a screen reader has its own way down), but read: an
            instruction, so it holds 4.5:1 (WCAG 1.4.3) */}
        <p
          className="text-xs font-medium tracking-widest uppercase"
          style={{ color: "var(--k-6b5030)", letterSpacing: "0.22em", fontFamily: "var(--font-sans)" }}
        >
          {t("hero.scroll")}
        </p>
        <span
          style={{
            display: "block",
            width: "2.2rem",
            height: "1rem",
            marginTop: "0.9rem",
            transform: "rotate(90deg)",
            background: "var(--orn-pencil-arrow) center / contain no-repeat",
          }}
        />
      </div>
    </section>
  );
}
