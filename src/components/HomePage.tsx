"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Folio } from "@/components/folio/Folio";
import { Intro } from "@/components/Intro";
import { HowWeWork } from "@/components/HowWeWork";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { Footer } from "@/components/Footer";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { FestiveBat } from "@/components/season/FestiveBat";
import { SeasonalParticles } from "@/components/season/SeasonalParticles";
import { TwinklingStars } from "@/components/TwinklingStars";
import { makeT, type Words } from "@/lib/copy/words";
import type { WorkShots } from "@/lib/site/shots";

/** The home page, as it was drawn before its words came from Notion: every
 *  section is a client component, handed its words by the server page, and
 *  the book its case studies, in order (src/lib/site/book.ts), and their
 *  pictures set in Notion (src/lib/site/shots.ts). */
export function HomePage({ words, book, shots }: { words: Words; book?: readonly string[]; shots?: WorkShots }) {
  const t = makeT(words);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <>
      {/* Twinkling stars on initial load */}
      <TwinklingStars />
      
      {/* Autumn's leaves, exactly as below; other seasons drift their own pieces
          (src/components/season/SeasonalParticles.tsx). */}
      {/* Global leaf layer: position:fixed, drifts across ALL sections continuously.
          zIndex 12 places leaves above the hero purple overlay (z-index 10) so they
          are visible from the very first second on mobile. Count is halved on mobile
          to keep GPU/CPU load manageable. */}
      <SeasonalParticles isMobile={isMobile} />
      <FestiveBat />

      <Nav words={words} home />
      <main>
        <Hero words={words} />
        
        {/* INTRO Section */}
        <Intro words={words} />
        
        {/* SELECTED WORKS: a book that fills the section (src/components/folio).
            Past it, the Festive lightbulb in the corner pulses (FestiveButton.tsx). */}
        <section
          id="work"
          data-festive-nudge=""
          className="relative overflow-hidden"
          style={{
            backgroundColor: "var(--k-eddba9)",
            paddingTop: isMobile ? "1.25rem" : "4rem",
            paddingBottom: isMobile ? "2rem" : "3.5rem",
          }}
        >
          <div className="container relative z-10 w-full" style={{ maxWidth: "100%", paddingBottom: isMobile ? "1rem" : "2rem" }}>
            <div className="section-label">{t("work.label")}</div>
            <h2
              className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight"
              style={{ color: "var(--color-ink)", fontWeight: 300, marginTop: isMobile ? "0.5rem" : "1.5rem" }}
            >
              {t("work.title")}
            </h2>
          </div>

          <div className="relative z-10">
            <Folio words={words} ids={book} shots={shots} />
          </div>

          <p className="relative z-10" style={{ textAlign: "center", paddingTop: isMobile ? "1.5rem" : "2.5rem" }}>
            <Link href="/work" className="pg-more-link">{`${t("work.all")} →`}</Link>
          </p>
        </section>

        {/* HOW WE WORK Section */}
        <HowWeWork words={words} />
        
        {/* EXPERIENCE DESIGN Section */}
        <BeforeAfterSlider words={words} />
      </main>
      <Footer />
      <UnderLeafSection words={words} />
    </>
  );
}
