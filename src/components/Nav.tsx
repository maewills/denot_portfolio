"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { NAV_LINKS, isCurrent, navHref } from "@/components/nav-links";
import { makeT, type Words } from "@/lib/copy/words";
import { FestivePopper } from "@/components/season/FestivePopper";
import { SeasonControls } from "@/components/season/SeasonControls";
import { SeasonPrompt } from "@/components/season/SeasonPrompt";

/** The link the Festive popper sits beside. */
const FESTIVE_BESIDE = "/field-notes";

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

  // GSAP entrance: logo + links stagger in on mount
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      // The links, and the Festive popper after Field Notes
      const links = linksRef.current?.querySelectorAll("a, [data-festive-popper]");

      // On the home page the hero's title flies up and becomes the logo
      // (TitleFlight), so the logo has no entrance of its own there: the
      // flight aims at it, and a logo still sliding in would move the spot
      // the title lands on.
      if (!flightLands) {
        gsap.from(logoRef.current, {
          opacity: 0,
          y: -12,
          duration: 0.7,
          delay: entranceDelay,
          ease: "power3.out",
        });
      }

      if (links) {
        gsap.from(Array.from(links), {
          opacity: 0,
          y: -10,
          stagger: 0.08,
          duration: 0.6,
          delay: entranceDelay + 0.1,
          ease: "power3.out",
        });
      }

      gsap.from(seasonRef.current, {
        opacity: 0,
        duration: 0.7,
        delay: entranceDelay + 0.4,
        ease: "power2.inOut",
      });

      gsap.from(badgeRef.current, {
        opacity: 0,
        duration: 0.7,
        delay: entranceDelay + 0.5,
        ease: "power2.inOut",
      });
    }, navRef);

    return () => ctx.revert();
  }, [entranceDelay, flightLands]);

  const handleLinkClick = () => setMenuOpen(false);

  return (
    <>
      <nav
        ref={navRef}
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
        style={{
          backgroundColor: scrolled ? "var(--nav-bg)" : "transparent",
          boxShadow: scrolled ? "0 8px 16px -14px rgb(var(--k-26-15-2) / 0.5)" : "none",
        }}
      >
        {/* On a desktop, three columns, the outer two of equal width, so the
            links sit at the very centre of the page (the outer columns give
            way, rather than overlap, where the window is too narrow) */}
        <div className="container h-16 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-6">
          {/* Logo */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load on purpose, like the nav's other links home: it replays the home intro */}
          <a
            ref={logoRef}
            data-nav-logo
            href="/"
            className="justify-self-start text-display text-xl font-medium hover:text-pumpkin transition-colors duration-200"
            style={{
              letterSpacing: "0.04em",
              color: "var(--color-ink)",
            }}
          >
            {t("nav.logo")}
          </a>

          {/* Desktop links, centred: the popper after Field Notes is matched
              by a blank of its width before Intro (nav-links in seasons.css) */}
          <div ref={linksRef} className="nav-links hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => {
              const anchor = (
                <a
                  key={link.href}
                  href={navHref(path, link.href)}
                  aria-current={isCurrent(path, link.href) ? "page" : undefined}
                  className="text-small font-medium hover-underline"
                  style={{ color: isCurrent(path, link.href) ? "var(--color-ink)" : "var(--color-charcoal)" }}
                >
                  {t(link.slot)}
                </a>
              );
              // Festive, an easter egg: a party popper on a sticker of its own, after Field Notes
              return link.href === FESTIVE_BESIDE ? (
                <span key={link.href} className="festive-beside">
                  {anchor}
                  <FestivePopper id="nav" words={words} />
                </span>
              ) : (
                anchor
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-4 justify-self-end">
            {/* Season picker: desktop here, phones in the menu */}
            <div ref={seasonRef} className="season-slot hidden md:flex">
              <SeasonControls id="nav" words={words} />
            </div>

            {/* Available badge: gives way to the picker until there is room for both */}
            <div
              ref={badgeRef}
              className="hidden xl:flex items-center gap-2 text-display"
              style={{ color: "var(--color-charcoal)", fontStyle: "italic", fontWeight: 500, fontSize: "1rem", letterSpacing: "0" }}
            >
              <span className="orn-fleuron" aria-hidden="true" />
              <span>{t("nav.badge")}</span>
            </div>

            {/* Hamburger */}
            <button
              className="md:hidden flex flex-col gap-1.5 p-1 touch-manipulation"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? t("nav.menu.close") : t("nav.menu.open")}
              aria-expanded={menuOpen}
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
        {/* The opening bookmark: once per browser, home page only */}
        {home && <SeasonPrompt words={words} />}
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="fixed top-16 left-0 right-0 z-40"
            style={{ backgroundColor: "var(--nav-bg)", boxShadow: "0 10px 18px -14px rgb(var(--k-26-15-2) / 0.5)" }}
          >
            <div className="container py-6 pb-8 flex flex-col gap-5">
              {NAV_LINKS.map((link) => {
                const anchor = (
                  <a
                    key={link.href}
                    href={navHref(path, link.href)}
                    aria-current={isCurrent(path, link.href) ? "page" : undefined}
                    onClick={handleLinkClick}
                    className="text-body text-lg font-medium hover-underline self-start"
                    style={{ color: isCurrent(path, link.href) ? "var(--color-ink)" : "var(--color-charcoal)" }}
                  >
                    {t(link.slot)}
                  </a>
                );
                return link.href === FESTIVE_BESIDE ? (
                  <span key={link.href} className="festive-beside self-start">
                    {anchor}
                    <FestivePopper id="menu" words={words} />
                  </span>
                ) : (
                  anchor
                );
              })}
              <span className="orn-flourish" aria-hidden="true" style={{ width: "min(100%, 14rem)" }} />
              {/* Choosing a season leaves the menu open, so the change can be seen */}
              <SeasonControls id="menu" words={words} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
