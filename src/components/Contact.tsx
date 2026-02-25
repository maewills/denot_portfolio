"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";

export function Contact() {
  const sectionRef  = useRef<HTMLElement>(null);
  const contentRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const children = contentRef.current?.querySelectorAll(".contact-reveal");
      if (children) {
        gsap.from(Array.from(children), {
          opacity: 0,
          y: 30,
          stagger: 0.14,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: contentRef.current,
            start: "top 80%",
            once: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [contentRef]);

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="w-full relative overflow-hidden"
      style={{
        background: "var(--color-paper)",
        paddingTop: "0",
        paddingBottom: "0",
      }}
    >

      <div className="relative max-w-6xl mx-auto px-6 lg:px-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">

          {/* Left — content */}
          <div ref={contentRef} className="lg:col-span-7 space-y-8">
          </div>
        </div>

        {/* Contact info row - full width */}
        <div className="contact-reveal grid grid-cols-2 gap-4" style={{ paddingLeft: '1rem', paddingRight: '1rem' }}>
          {/* Left column */}
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "var(--color-mist)",
            }}
          >
            Available for new projects · taking limited engagements
          </p>
          
          {/* Right column */}
          <p
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "var(--color-mist)",
              textAlign: "right",
            }}
          >
            <a
              href="mailto:hello@denot.app"
              className="text-ash hover:text-pumpkin transition-colors duration-25"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.85rem",
                fontWeight: 500,
                color: "var(--color-ash)",
                textDecoration: "none",
              }}
            >
              hello@denot.app
            </a>
            {" · "}
            <a
              href="https://github.com/eliasvann"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ash hover:text-pumpkin transition-colors duration-200"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.85rem",
                fontWeight: 500,
                color: "var(--color-ash)",
                textDecoration: "none",
              }}
            >
              GitHub ↗
            </a>
            {" · "}
            <a
              href="https://linkedin.com/in/eliasvann"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ash hover:text-pumpkin transition-colors duration-200"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.85rem",
                fontWeight: 500,
                color: "var(--color-ash)",
                textDecoration: "none",
              }}
            >
              LinkedIn ↗
            </a>
            {" · "}
            <a
              href="https://read.cv/eliasvann"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ash hover:text-pumpkin transition-colors duration-200"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: "0.85rem",
                fontWeight: 500,
                color: "var(--color-ash)",
                textDecoration: "none",
              }}
            >
              Read.cv ↗
            </a>
          </p>
        </div>
      </div>

    </section>
  );
}
