"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { NAV_LINKS, isCurrent, navHref } from "@/components/nav-links";
import { makeT, type Words } from "@/lib/copy/words";

export function Nav({ words }: { words: Words }) {
  const t = makeT(words);
  const [scrolled, setScrolled]   = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const navRef    = useRef<HTMLElement>(null);
  const logoRef   = useRef<HTMLAnchorElement>(null);
  const linksRef  = useRef<HTMLDivElement>(null);
  const badgeRef  = useRef<HTMLDivElement>(null);
  const pathname  = usePathname();
  // The home page's intro plays for two seconds before the nav comes in;
  // anywhere else there is no intro to wait for.
  const entranceDelay = pathname === "/" ? 2.0 : 0.1;

  // Scroll detection
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // GSAP entrance — logo + links stagger in on mount
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const links = linksRef.current?.querySelectorAll("a");

      gsap.from(logoRef.current, {
        opacity: 0,
        y: -12,
        duration: 0.7,
        delay: entranceDelay,
        ease: "power3.out",
      });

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

      gsap.from(badgeRef.current, {
        opacity: 0,
        duration: 0.7,
        delay: entranceDelay + 0.5,
        ease: "power2.inOut",
      });
    }, navRef);

    return () => ctx.revert();
  }, [entranceDelay]);

  const handleLinkClick = () => setMenuOpen(false);

  return (
    <>
      <nav
        ref={navRef}
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-500"
        style={{
          backgroundColor: scrolled ? "var(--color-paper)" : "transparent",
          borderBottom: scrolled ? "1px solid var(--color-rule)" : "1px solid transparent",
        }}
      >
        <div className="container h-16 flex items-center justify-between">
          {/* Logo */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full page load on purpose, like the nav's other links home: it replays the home intro */}
          <a
            ref={logoRef}
            href="/"
            className="text-display text-xl font-medium hover:text-pumpkin transition-colors duration-200"
            style={{
              letterSpacing: "0.04em",
              color: "var(--color-ink)",
            }}
          >
            {t("nav.logo")}
          </a>

          {/* Desktop links */}
          <div ref={linksRef} className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={navHref(pathname, link.href)}
                aria-current={isCurrent(pathname, link.href) ? "page" : undefined}
                className="text-small font-medium hover-underline transition-colors duration-200 hover:text-pumpkin"
                style={{ color: isCurrent(pathname, link.href) ? "var(--color-pumpkin)" : "var(--color-charcoal)" }}
              >
                {t(link.slot)}
              </a>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-4">
            {/* Available badge */}
            <div
              ref={badgeRef}
              className="hidden md:flex items-center gap-2 text-caption font-medium"
              style={{ color: "var(--color-ash)" }}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0 illus-flicker"
                style={{ backgroundColor: "var(--color-pumpkin)" }}
              />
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
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="fixed top-16 left-0 right-0 z-40 border-b"
            style={{ backgroundColor: "var(--color-paper)", borderColor: "var(--color-rule)" }}
          >
            <div className="container py-6 pb-8 flex flex-col gap-5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={navHref(pathname, link.href)}
                  aria-current={isCurrent(pathname, link.href) ? "page" : undefined}
                  onClick={handleLinkClick}
                  className="text-body text-lg font-medium hover-underline hover:text-pumpkin transition-colors duration-200"
                  style={{ color: isCurrent(pathname, link.href) ? "var(--color-pumpkin)" : "var(--color-charcoal)" }}
                >
                  {t(link.slot)}
                </a>
              ))}
              <div className="border-t" style={{ borderColor: "var(--color-rule)" }}></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
