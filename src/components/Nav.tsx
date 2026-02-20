"use client";

import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "@/lib/gsap";

const NAV_LINKS = [
  { href: "#work",    label: "Work" },
  { href: "#skills",  label: "Skills" },
  { href: "#about",   label: "About" },
  { href: "#contact", label: "Contact" },
];

export function Nav() {
  const [scrolled, setScrolled]   = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const navRef    = useRef<HTMLElement>(null);
  const logoRef   = useRef<HTMLAnchorElement>(null);
  const linksRef  = useRef<HTMLDivElement>(null);
  const badgeRef  = useRef<HTMLDivElement>(null);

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
        delay: 2.0,
        ease: "power3.out",
      });

      if (links) {
        gsap.from(Array.from(links), {
          opacity: 0,
          y: -10,
          stagger: 0.08,
          duration: 0.6,
          delay: 2.1,
          ease: "power3.out",
        });
      }

      gsap.from(badgeRef.current, {
        opacity: 0,
        duration: 0.7,
        delay: 2.5,
        ease: "power2.inOut",
      });
    }, navRef);

    return () => ctx.revert();
  }, []);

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
        <div className="max-w-6xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
          {/* Logo */}
          <a
            ref={logoRef}
            href="#"
            className="font-display text-xl font-medium"
            style={{
              fontFamily: "var(--font-display)",
              letterSpacing: "0.04em",
              color: "var(--color-ink)",
            }}
          >
            Elias Vann
          </a>

          {/* Desktop links */}
          <div ref={linksRef} className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium hover-underline transition-colors duration-200"
                style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)" }}
                onMouseEnter={(e) => ((e.target as HTMLElement).style.color = "var(--color-pumpkin)")}
                onMouseLeave={(e) => ((e.target as HTMLElement).style.color = "var(--color-charcoal)")}
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-4">
            {/* Available badge */}
            <div
              ref={badgeRef}
              className="hidden md:flex items-center gap-2 text-xs font-medium"
              style={{ color: "var(--color-ash)", fontFamily: "var(--font-sans)" }}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0 illus-flicker"
                style={{ backgroundColor: "var(--color-pumpkin)" }}
              />
              <span>Available</span>
            </div>

            {/* Hamburger */}
            <button
              className="md:hidden flex flex-col gap-1.5 p-1"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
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
            <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col gap-5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleLinkClick}
                  className="text-lg font-medium hover-underline"
                  style={{ color: "var(--color-charcoal)", fontFamily: "var(--font-sans)" }}
                >
                  {link.label}
                </a>
              ))}
              <div
                className="flex items-center gap-2 text-xs font-medium pt-2 border-t"
                style={{ color: "var(--color-ash)", borderColor: "var(--color-rule)", fontFamily: "var(--font-sans)" }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--color-pumpkin)" }} />
                <span>Available for projects</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
