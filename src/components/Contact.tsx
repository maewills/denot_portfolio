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
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReduced || isTouch) return; // Skip GSAP scroll animations on touch devices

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
        <div className="contact-reveal" style={{ paddingLeft: '1rem', paddingRight: '1rem' }}>
          {/* Contact information moved to UnderLeafSection */}
        </div>
      </div>

    </section>
  );
}
