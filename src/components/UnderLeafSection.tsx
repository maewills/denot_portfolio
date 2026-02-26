"use client";

import React, { useState, useEffect } from "react";
import { useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function UnderLeafSection() {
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
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) return; // Skip GSAP scroll animations on touch devices

    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 30,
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
      className="section"
      style={{ 
        backgroundColor: "#D7C090",
        paddingTop: isMobile ? "0rem" : "0rem",
        paddingBottom: isMobile ? "4rem" : "6rem",
        position: "relative",
        zIndex: 20
      }}
    >
      <div className="container mx-auto px-6 lg:px-16">
        <div ref={contentRef}>
          {/* Main content - redesigned layout */}
          <div className="max-w-4xl mx-auto">
            {/* Single row layout with consistent spacing */}
            <div className="flex flex-col lg:flex-row items-start justify-between gap-12 lg:gap-16">
              
              {/* Left side - empty now */}
              <div className="flex-1">
                {/* Content removed - moved to center above MW */}
              </div>
              
              {/* Right side - Credits */}
              <div className="flex-1 lg:text-right">
                {/* Content removed - now under MW sigil */}
              </div>
            </div>
            
            {/* Contact info above MW */}
            <div className="text-center mt-12 mb-16">
              <div className="flex flex-col items-center justify-center gap-2 text-sm sm:flex-row sm:gap-3" style={{ color: "var(--color-ash)" }}>
                <a
                  href="mailto:hello@denot.app"
                  className="transition-colors duration-300 hover:scale-105 transform"
                  style={{ textDecoration: "none", color: "var(--color-ink)" }}
                >
                  hello@denot.app
                </a>
                <span className="hidden sm:inline" style={{ color: "var(--color-rule)", fontSize: "0.8rem" }}>·</span>
                <a
                  href="https://github.com/eliasvann"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors duration-300 hover:scale-105 transform"
                  style={{ textDecoration: "none", color: "var(--color-ink)" }}
                >
                  GitHub
                </a>
                <span className="hidden sm:inline" style={{ color: "var(--color-rule)", fontSize: "0.8rem" }}>·</span>
                <a
                  href="https://linkedin.com/in/eliasvann"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors duration-300 hover:scale-105 transform"
                  style={{ textDecoration: "none", color: "var(--color-ink)" }}
                >
                  LinkedIn
                </a>
                <span className="hidden sm:inline" style={{ color: "var(--color-rule)", fontSize: "0.8rem" }}>·</span>
                <a
                  href="https://read.cv/eliasvann"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors duration-300 hover:scale-105 transform"
                  style={{ textDecoration: "none", color: "var(--color-ink)" }}
                >
                  Read.cv
                </a>
              </div>
            </div>

            {/* Centered MW sigil */}
            <div style={{ marginTop: "5rem", marginBottom: "3rem" }}>
              <div className="flex items-center justify-center">
                <div className="flex items-center gap-4">
                  <div
                    style={{
                      width: '40px',
                      height: '1px',
                      background: 'linear-gradient(90deg, transparent, var(--color-pumpkin))'
                    }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: "var(--color-ink)", opacity: 0.6 }}
                  />
                  <span
                    className="font-serif italic text-base tracking-widest"
                    style={{
                      fontFamily: "Georgia, serif",
                      letterSpacing: "0.12em",
                      color: "var(--color-ink)"
                    }}
                  >
                    MW
                  </span>
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: "var(--color-ink)", opacity: 0.6 }}
                  />
                  <div
                    style={{
                      width: '40px',
                      height: '1px',
                      background: 'linear-gradient(90deg, var(--color-pumpkin), transparent)'
                    }}
                  />
                </div>
              </div>
            </div>
            
            {/* Copyright under MW */}
            <div className="text-center mt-6 space-y-2">
              <p className="text-sm leading-relaxed sm:hidden" style={{ color: "var(--color-ash)" }}>
                Built with
              </p>
              <p className="text-sm leading-relaxed sm:hidden" style={{ color: "var(--color-ash)" }}>
                Next.js · React · GSAP · Tailwind · TypeScript
              </p>
              <p className="text-sm leading-relaxed hidden sm:block" style={{ color: "var(--color-ash)" }}>
                Built with Next.js · React · GSAP · Tailwind · TypeScript
              </p>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-ash)" }}>
                © 2026 Megan Williams. Made with intention.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
