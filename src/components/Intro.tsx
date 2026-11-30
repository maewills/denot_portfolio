"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { makeT, type Words } from "@/lib/copy/words";

export function Intro({ words }: { words: Words }) {
  const t = makeT(words);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;

    // On touch/mobile: skip GSAP ScrollTrigger animation — just show content
    // ScrollTrigger can fail to fire on Samsung without Lenis driving updates
    if (isTouch) return;

    const ctx = gsap.context(() => {
      const elements = contentRef.current?.querySelectorAll(".intro-element");
      if (elements) {
        gsap.from(elements, {
          opacity: 0,
          y: 30,
          duration: 1,
          stagger: 0.2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="intro"
      className="section min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ 
        background: "linear-gradient(180deg, #E9D5A6 0%, #EDDCA9 100%)",
        paddingBottom: "1rem"
      }}
    >
      {/* No gradient overlay - seamless blend with Hero fade */}

      {/* Main content */}
      <div ref={contentRef} className="container relative z-10 w-full">
        <div className="space-y-12">
          {/* Section label */}
          <div className="section-label intro-element">
            {t("intro.label")}
          </div>

          {/* Main statement */}
          <div className="intro-element">
            <div className="max-w-[100%] lg:max-w-[85%] pb-16">
              <p className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ 
                color: "var(--color-ink)",
                fontWeight: 300,
                paddingBottom: "4rem"
              }}>
                {t("intro.title")}
              </p>
            </div>

            {/* Two-column layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
              {/* Left column - existing content */}
              <div className="intro-element space-y-6 pt-8">
                <p className="text-body text-lg lg:text-xl leading-relaxed">
                  {t("intro.body")}
                </p>
                <p className="text-body text-lg lg:text-xl leading-relaxed font-medium" style={{ color: "var(--color-ink)" }}>
                  {t("intro.builds.heading")}
                </p>
                <ul className="space-y-3 text-body text-lg lg:text-xl leading-relaxed">
                  {(["intro.builds.1", "intro.builds.2", "intro.builds.3", "intro.builds.4", "intro.builds.5"] as const).map((k) =>
                    t(k) ? (
                      <li key={k} className="flex items-start gap-3">
                        <span style={{ color: "var(--color-pumpkin)", marginTop: "0.25rem" }}>•</span>
                        <span>{t(k)}</span>
                      </li>
                    ) : null,
                  )}
                </ul>
              </div>

              {/* Right column - new content block */}
              <div className="content-block intro-element -mt-20" style={{ marginTop: "0", transform: "rotate(-1.5deg)", backgroundColor: "#F2E5C6" }}>
                <p className="text-body text-lg lg:text-xl leading-relaxed">
                  {t("intro.card.1")}
                </p>
                {t("intro.card.2") ? (
                  <p className="text-body text-lg lg:text-xl leading-relaxed mt-4">
                    {t("intro.card.2")}
                  </p>
                ) : null}
                {t("intro.card.3") ? (
                  <p className="text-body text-lg lg:text-xl leading-relaxed mt-4">
                    {t("intro.card.3")}
                  </p>
                ) : null}
                {t("intro.card.4") ? (
                  <p className="text-body text-lg lg:text-xl leading-relaxed mt-4">
                    {t("intro.card.4")}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
