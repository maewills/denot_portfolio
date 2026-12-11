"use client";

import { useState, useEffect, useRef, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/lib/browser/use-reduced-motion";
import { useLeaving } from "@/lib/motion/use-leaving";
import { entrancePlays } from "@/lib/motion/entrance";
import { NAV_LINKS, isCurrent, navHref } from "@/components/chrome/nav-links";
import { makeT, type Words } from "@/lib/copy/words";
import { holdPage } from "@/lib/motion/page-hold";
import { FestiveButton } from "@/components/season/FestiveButton";
import { SeasonControls } from "@/components/season/SeasonControls";
import { SeasonPrompt } from "@/components/season/SeasonPrompt";

/** The phone menu, for its button's aria-controls. */
const MENU_ID = "nav-menu";

/** The phone menu's corners, each with a floral sprig: top left, top right, bottom right, bottom left. */
const CORNERS = ["tl", "tr", "br", "bl"] as const;

/** How long the phone menu takes to fade out (globals.css, "The phone menu", fades it in and out). */
const MENU_FADE_MS = 200;

/**
 * `home`: drawn on the home page. The home page says so rather than the nav
 * asking usePathname(): behind the site's rewrites (next.config.ts), a
 * prerendered page's path on the server need not be "/" (Next.js's
 * usePathname docs), and a nav drawn for another page there no longer
 * matched the browser's, so React threw the page away and drew it again,
 * which put the server's autumn back on <html> over the visitor's season.
 */
export function Nav({ words, home = false }: { words: Words; home?: boolean }) {
  const t = makeT(words);
  const [scrolled, setScrolled]   = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const navRef    = useRef<HTMLElement>(null);
  const logoRef   = useRef<HTMLAnchorElement>(null);
  const linksRef  = useRef<HTMLDivElement>(null);
  const badgeRef  = useRef<HTMLDivElement>(null);
  const seasonRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const bulbRef   = useRef<HTMLButtonElement>(null);
  const still     = useReducedMotion();
  // the sheet fades out (globals.css, "The phone menu") before it is taken out
  const sheet     = useLeaving(menuOpen, still ? 0 : MENU_FADE_MS);
  const pathname  = usePathname();
  const path      = home ? "/" : pathname;
  // The home page's intro plays for two seconds before the nav comes in;
  // anywhere else there is no intro to wait for.
  const entranceDelay = home ? 2.0 : 0.1;
  // The home page is where the title flies into the nav (TitleFlight).
  const flightLands = home;

  // Scroll detection: from where the page already is (scrolled before the
  // nav hydrated, or reloaded part way down), then as it scrolls
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 48);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // GSAP entrance: logo + links stagger in on mount. They wait, unseen from
  // the first paint, for this (globals.css, "Entrances"), so it brings them
  // in to an explicit end rather than "from" whatever they are drawn at.
  useEffect(() => {
    if (!entrancePlays("motion", navRef.current)) return;

    const ctx = gsap.context(() => {
      const links = linksRef.current?.querySelectorAll("a");

      // On the home page the hero's title flies up and becomes the logo
      // (TitleFlight), so the logo has no entrance of its own there: the
      // flight aims at it, and a logo still sliding in would move the spot
      // the title lands on.
      if (!flightLands) {
        gsap.fromTo(logoRef.current, { opacity: 0, y: -12 }, {
          opacity: 1,
          y: 0,
          duration: 0.7,
          delay: entranceDelay,
          ease: "power3.out",
        });
      }

      if (links) {
        gsap.fromTo(Array.from(links), { opacity: 0, y: -10 }, {
          opacity: 1,
          y: 0,
          stagger: 0.08,
          duration: 0.6,
          delay: entranceDelay + 0.1,
          ease: "power3.out",
        });
      }

      gsap.fromTo(seasonRef.current, { opacity: 0 }, {
        opacity: 1,
        duration: 0.7,
        delay: entranceDelay + 0.4,
        ease: "power2.inOut",
      });

      gsap.fromTo(badgeRef.current, { opacity: 0 }, {
        opacity: 1,
        duration: 0.7,
        delay: entranceDelay + 0.5,
        ease: "power2.inOut",
      });

      // The lightbulb in the corner comes in with the picker. It is drawn
      // over the hero's night, so it would otherwise be lit there from the
      // first paint, and pop alight as the home page starts again.
      if (entrancePlays("motion", bulbRef.current)) {
        gsap.fromTo(bulbRef.current, { opacity: 0 }, {
          opacity: 1,
          duration: 0.7,
          delay: entranceDelay + 0.4,
          ease: "power2.inOut",
        });
      }
    }, navRef);

    return () => ctx.revert();
  }, [entranceDelay, flightLands]);

  // The phone menu, open: one sheet with the bar, over the whole page, which
  // holds still and out of reach beneath it (page-hold.ts). Escape closes it
  // and hands the keyboard back to its button; so does the window growing
  // wide enough for the desktop nav, which has no menu.
  useEffect(() => {
    const nav = navRef.current;
    if (!menuOpen || !nav) return;
    const root = document.documentElement;
    root.dataset.menu = "open";
    const release = holdPage(nav);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const onResize = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
      release();
      delete root.dataset.menu;
    };
  }, [menuOpen]);

  const handleLinkClick = () => setMenuOpen(false);

  return (
    <>
      <nav
        ref={navRef}
        aria-label={t("nav.label")}
        // its pieces are unseen from the first paint until they come in
        data-entrance="motion"
        // the bar has its paper: the picker takes it too (seasons.css, "Picker")
        data-paper={scrolled || menuOpen ? "" : undefined}
        className="fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow]"
        style={{
          // With the phone menu open, the bar is the top of its sheet: the
          // same paper, and no shadow between them
          backgroundColor: scrolled || menuOpen ? "var(--nav-bg)" : "transparent",
          boxShadow: scrolled && !menuOpen ? "0 8px 16px -14px rgb(var(--k-26-15-2) / 0.5)" : "none",
          transitionDuration: menuOpen ? "0.2s" : "0.5s",
        }}
      >
        {/* Three columns, the outer two of equal width, so what is in the
            middle sits at the very centre of the page (the outer columns give
            way, rather than overlap, where the window is too narrow): on a
            desktop the links, on a phone the season picker. The ground's
            glow never rises behind this bar (GroundGlow.tsx). */}
        <div data-ground-ceiling="" className="container h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-4 md:gap-6">
          {/* Logo */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load on purpose, like the nav's other links home: it replays the home intro */}
          <a
            ref={logoRef}
            data-nav-logo
            data-enter={flightLands ? "flight" : ""}
            href="/"
            className="justify-self-start text-display text-xl font-medium hover:text-pumpkin transition-colors duration-200"
            style={{
              letterSpacing: "0.04em",
              color: "var(--color-ink)",
            }}
          >
            {t("nav.logo")}
          </a>

          {/* Desktop links, in the middle column: at the centre of the page */}
          <div ref={linksRef} className="nav-links hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                data-enter=""
                href={navHref(path, link.href)}
                aria-current={isCurrent(path, link.href) ? "page" : undefined}
                className="text-small font-medium hover-underline"
                style={{ color: isCurrent(path, link.href) ? "var(--color-ink)" : "var(--color-charcoal)" }}
              >
                {t(link.slot)}
              </a>
            ))}
          </div>

          {/* Right side: on a phone its pieces stand in the bar's columns
              themselves (display: contents), the picker in the middle one */}
          <div className="flex items-center gap-4 justify-self-end max-md:contents">
            {/* Season picker: in the bar at every width, so a season is a
                tap or two away; on a phone one glyph at the centre of the
                bar, where the opening bookmark hangs from it */}
            <div ref={seasonRef} data-enter="" className="season-slot flex max-md:justify-self-center">
              <SeasonControls id="nav" words={words} bookmark={home} />
            </div>

            {/* Available badge: gives way to the picker until there is room for both */}
            <div
              ref={badgeRef}
              data-enter=""
              className="hidden xl:flex items-center gap-2 text-display"
              style={{ color: "var(--color-charcoal)", fontStyle: "italic", fontWeight: 500, fontSize: "1rem", letterSpacing: "0" }}
            >
              <span className="orn-fleuron" aria-hidden="true" />
              <span>{t("nav.badge")}</span>
            </div>

            {/* Hamburger */}
            <button
              ref={menuButtonRef}
              className="nav-menu-button md:hidden flex flex-col gap-1.5 justify-self-end touch-manipulation"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? t("nav.menu.close") : t("nav.menu.open")}
              aria-expanded={menuOpen}
              aria-controls={MENU_ID}
            >
              <span
                className="block w-5 h-px transition-all duration-300 origin-center"
                style={{
                  backgroundColor: "var(--color-ink)",
                  transform: menuOpen ? "rotate(45deg) translate(4px, 4px)" : "none",
                }}
              />
              <span
                className="block w-5 h-px transition-all duration-300"
                style={{ backgroundColor: "var(--color-ink)", opacity: menuOpen ? 0 : 1 }}
              />
              <span
                className="block w-5 h-px transition-all duration-300 origin-center"
                style={{
                  backgroundColor: "var(--color-ink)",
                  transform: menuOpen ? "rotate(-45deg) translate(4px, -4px)" : "none",
                }}
              />
            </button>
          </div>
        </div>

        {/* The phone menu: a sheet under the bar, to the foot of the screen,
            laid out as a book's contents page (globals.css, "The phone menu") */}
        {sheet.drawn && (
            <div id={MENU_ID} className="nav-menu md:hidden" data-leaving={sheet.leaving ? "" : undefined} inert={sheet.leaving}>
              <div className="nav-menu-page">
                {/* the site's floral sprigs, one in each corner of the page */}
                {CORNERS.map((corner) => (
                  <i key={corner} className={`nav-menu-corner nav-menu-corner-${corner}`} aria-hidden="true" />
                ))}
                <div className="container nav-menu-body">
                  <h2 className="nav-menu-head">
                    <span className="orn-fleuron" aria-hidden="true" />
                    {t("nav.menu.contents")}
                  </h2>
                  <ol className="nav-menu-contents">
                    {NAV_LINKS.map((link, i) => (
                      <li key={link.href} style={{ "--i": i } as CSSProperties}>
                        <a
                          href={navHref(path, link.href)}
                          aria-current={isCurrent(path, link.href) ? "page" : undefined}
                          onClick={handleLinkClick}
                          className="nav-menu-link"
                        >
                          <span className="nav-menu-title">{t(link.slot)}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          )}

        {/* The opening bookmark: once per browser, home page only */}
        {home && <SeasonPrompt words={words} />}
      </nav>

      {/* Festive, an easter egg: the lightbulb in the bottom right-hand corner,
          home page only, where the Festive pieces are. Its own landmark, so a
          screen reader's list of the page's parts has it; outside the nav,
          whose entrance may move it, as the bulb is fixed to the screen. */}
      {home && (
        <aside aria-label={t("nav.season.festive")}>
          <FestiveButton words={words} ref={bulbRef} />
        </aside>
      )}
    </>
  );
}
