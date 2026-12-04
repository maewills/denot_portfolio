"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { entrancePlays } from "@/lib/motion/entrance";
import { NAV_LINKS, isCurrent, navHref } from "@/components/nav-links";
import { makeT, type Words } from "@/lib/copy/words";
import { holdPage } from "@/lib/page-hold";
import { FestiveButton } from "@/components/season/FestiveButton";
import { SeasonControls } from "@/components/season/SeasonControls";
import { SeasonPrompt } from "@/components/season/SeasonPrompt";

/** The phone menu, for its button's aria-controls. */
const MENU_ID = "nav-menu";

/** The phone menu's corners, each with a floral sprig: top left, top right, bottom right, bottom left. */
const CORNERS = ["tl", "tr", "br", "bl"] as const;

/** How the phone menu's chapters come in: one after another, rising a little. */
const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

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
  const still     = useReducedMotion() ?? false;
  const pathname  = usePathname();
  const path      = home ? "/" : pathname;
  // The home page's intro plays for two seconds before the nav comes in;
  // anywhere else there is no intro to wait for.
  const entranceDelay = home ? 2.0 : 0.1;
  // The home page is where the title flies into the nav (TitleFlight).
  const flightLands = home;

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 48);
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
        // its pieces are unseen from the first paint until they come in
        data-entrance="motion"
        className="fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow]"
        style={{
          // With the phone menu open, the bar is the top of its sheet: the
          // same paper, and no shadow between them
          backgroundColor: scrolled || menuOpen ? "var(--nav-bg)" : "transparent",
          boxShadow: scrolled && !menuOpen ? "0 8px 16px -14px rgb(var(--k-26-15-2) / 0.5)" : "none",
          transitionDuration: menuOpen ? "0.2s" : "0.5s",
        }}
      >
        {/* On a desktop, three columns, the outer two of equal width, so the
            links sit at the very centre of the page (the outer columns give
            way, rather than overlap, where the window is too narrow). The
            ground's glow never rises behind this bar (GroundGlow.tsx). */}
        <div data-ground-ceiling="" className="container h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6">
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

          {/* Right side */}
          <div className="flex items-center gap-4 justify-self-end">
            {/* Season picker: desktop here, phones in the menu */}
            <div ref={seasonRef} data-enter="" className="season-slot hidden md:flex">
              <SeasonControls id="nav" words={words} />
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
              className="nav-menu-button md:hidden flex flex-col gap-1.5 touch-manipulation"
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
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id={MENU_ID}
              className="nav-menu md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: still ? 0 : 0.2 }}
            >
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
                  <motion.ol
                    className="nav-menu-contents"
                    initial="closed"
                    animate="open"
                    variants={{ open: { transition: { staggerChildren: still ? 0 : 0.05, delayChildren: still ? 0 : 0.05 } } }}
                  >
                    {NAV_LINKS.map((link) => (
                      <motion.li
                        key={link.href}
                        variants={{
                          closed: { opacity: 0, y: still ? 0 : 10 },
                          open: { opacity: 1, y: 0, transition: { duration: still ? 0 : 0.35, ease: EASE_OUT } },
                        }}
                      >
                        <a
                          href={navHref(path, link.href)}
                          aria-current={isCurrent(path, link.href) ? "page" : undefined}
                          onClick={handleLinkClick}
                          className="nav-menu-link"
                        >
                          <span className="nav-menu-title">{t(link.slot)}</span>
                        </a>
                      </motion.li>
                    ))}
                  </motion.ol>
                  {/* Then the season picker, under its own label, ruled off
                      as Contents is. Choosing a season leaves the menu
                      open, so the change can be seen. */}
                  <div className="nav-menu-season">
                    <p className="nav-menu-head" aria-hidden="true">
                      <span className="orn-fleuron" />
                      {t("nav.season.label")}
                    </p>
                    <SeasonControls id="menu" words={words} />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* The opening bookmark: once per browser, home page only */}
        {home && <SeasonPrompt words={words} />}
      </nav>

      {/* Festive, an easter egg: the lightbulb in the bottom right-hand corner */}
      <FestiveButton words={words} ref={bulbRef} />
    </>
  );
}
