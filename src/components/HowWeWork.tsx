"use client";

import React, { useState, useEffect } from "react";
import { useRef } from "react";
import { gsap } from "@/lib/gsap";
import { entrancePlays } from "@/lib/motion/entrance";
import Link from "next/link";
import { fillIn, makeT, type Words } from "@/lib/copy/words";
import { PERSON, PROFILES } from "@/lib/site/person";
import { LibraryCard } from "@/components/LibraryCard";
import { Decorations } from "@/components/season/Decorations";
import { ABOUT_LANDSCAPE } from "@/lib/season/scenery";

export function HowWeWork({ words }: { words: Words }) {
  const t = makeT(words);
  const [isMobile, setIsMobile] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    // Skip GSAP scroll animations on touch devices and with reduced motion.
    // Where it plays, the words wait unseen from the first paint (globals.css,
    // "Entrances").
    if (!entrancePlays("desktop", sectionRef.current)) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(contentRef.current, { opacity: 0, y: 40 }, {
        opacity: 1,
        y: 0,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="about"
      data-entrance="desktop"
      className="section season-band"
      style={{
        backgroundColor: "var(--k-ebdaa9)",
        backgroundImage: "url('/denot background var flipped.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: isMobile ? "scroll" : "fixed", // fixed is broken on mobile Android
        paddingTop: isMobile ? "4rem" : "var(--section-padding-y)",
        paddingBottom: isMobile ? "4rem" : "var(--section-padding-y)"
      }}
    >
      {/* Other seasons regrade the same picture on a layer of its own (hidden in
          autumn, seasons.css); Festive pieces sit in its trees, under the words. */}
      <div className="season-band-layer" aria-hidden="true">
        <div className="season-band-bg" />
        <Decorations land={ABOUT_LANDSCAPE} id="about-scene" fixed />
      </div>
      <div className="container container-tight content-left season-band-content">
        <div ref={contentRef} data-enter="" style={{ position: "relative" }}>
          {/* The ownership stamp: the one stamp on this screen */}
          <p className="stamp stamp-box stamp-purple stamp-owner about-stamp" aria-hidden="true">
            {t("ex.stamp.1")}
            <br />
            {t("ex.stamp.2")}
            <br />
            {t("ex.stamp.3")}
          </p>

          {/* Section label */}
          <div className="section-label mb-12">
            {t("about.label")}
          </div>

          {/* Main statement */}
          <p className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ color: "var(--color-ink)", fontWeight: 300, paddingBottom: "4rem" }}>
            {t("about.title")}
          </p>

          {/* Main content */}
          <div className="space-y-8">
            <div className="space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed font-medium">
                {t("about.body.1")}
              </p><br></br>
              
              <p className="text-body text-lg lg:text-xl leading-relaxed italic">
                {t("about.body.2")}
              </p>
            </div>

            <div className="space-y-4">
              <p className="text-body text-lg lg:text-xl leading-relaxed font-light">
                {t("about.body.3")}
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed font-light">
                {t("about.body.4")}
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed font-light">
                {t("about.body.5")}
              </p>
            </div>

            <div className="my-8" style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
              <p className="pull-quote" style={{ margin: 0 }}>
                {t("about.pullquote")}
              </p>
              
            </div>

            <div className="space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                {t("about.body.6")}
              </p><br></br>
              
              <p className="text-body text-lg lg:text-xl leading-relaxed font-medium">
                {t("about.body.7")}
              </p><br></br>
              </div>


            

            <p className="text-body text-lg lg:text-xl leading-relaxed">
              {t("about.body.8")}
            </p>

            <p style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem 2rem", paddingTop: "1rem" }}>
              <Link href="/about" className="pg-more-link pencil-arrow">{t("about.more")}</Link>
              <Link href="/cv" className="pg-more-link pencil-arrow">{t("about.cv")}</Link>
            </p>
            <p className="text-body" style={{ fontSize: "0.9rem", display: "flex", flexWrap: "wrap", gap: "0.25rem 1rem" }} data-track-location="home_about">
              <span>{fillIn(t("about.follow"), { handle: PERSON.handle })}</span>
              {PROFILES.filter((profile) => profile.primary).map((profile) => (
                <a key={profile.id} href={profile.href} rel="me noopener" target="_blank" data-social={profile.id} style={{ color: "var(--k-8a3a05)", textDecoration: "underline", textUnderlineOffset: "0.2em" }}>
                  {t(`profile.social.${profile.id}.label`)}
                </a>
              ))}
            </p>

            {/* The library card: where to write to */}
            <div style={{ paddingTop: "3rem" }}>
              <LibraryCard words={words} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
