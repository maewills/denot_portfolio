"use client";

import React, { useState, useEffect } from "react";
import { useRef } from "react";
import Link from "next/link";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { PERSON, PRIMARY_PROFILES } from "@/lib/site/person";

export function HowWeWork() {
  const [isMobile, setIsMobile] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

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
        y: 40,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      });

      const listItems = listRef.current?.querySelectorAll("li");
      if (listItems) {
        gsap.from(Array.from(listItems), {
          opacity: 0,
          x: -20,
          stagger: 0.1,
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: {
            trigger: listRef.current,
            start: "top 85%",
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
      id="about"
      className="section"
      style={{
        backgroundColor: "#EBDAA9",
        backgroundImage: "url('/denot background var flipped.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: isMobile ? "scroll" : "fixed", // fixed is broken on mobile Android
        paddingTop: isMobile ? "4rem" : "var(--section-padding-y)",
        paddingBottom: isMobile ? "4rem" : "var(--section-padding-y)"
      }}
    >
      <div className="container container-tight content-left">
        <div ref={contentRef}>
          {/* Section label */}
          <div className="section-label mb-12">
            ABOUT
          </div>

          {/* Main statement */}
          <p className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ color: "var(--color-ink)", fontWeight: 300, paddingBottom: "4rem" }}>
            A London based one-person studio
          </p>

          {/* Main content */}
          <div className="space-y-8">
            <div className="space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed font-medium">
                Led by Megan Aileen Williams, working across concept, product design, and development, Denot is hands-on from first framing through to shipped product.
              </p><br></br>
              
              <p className="text-body text-lg lg:text-xl leading-relaxed italic">
                Megan designs digital experiences; choreographing systems people can gracefully move through.
              </p>
            </div>

            <div className="space-y-4">
              <p className="text-body text-lg lg:text-xl leading-relaxed font-light">
                With a steady pull toward the vintage and the uncanny.
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed font-light">
                A taste for the surreal.
              </p>
              <p className="text-body text-lg lg:text-xl leading-relaxed font-light">
                A fondness for mystery.
              </p>
            </div>

            <div className="my-8" style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
              {/* Line above */}
              <div style={{
                height: '1px',
                background: 'linear-gradient(90deg, transparent, var(--color-pumpkin), transparent)',
                marginBottom: '2rem'
              }} />
              
              <p className="text-display text-2xl lg:text-3xl leading-relaxed" style={{ color: "var(--color-pumpkin)" }}>
                That sensibility shows up in the builds as tone, pacing, and detail.
              </p>
              
              {/* Line below */}
              <div style={{
                height: '1px',
                background: 'linear-gradient(90deg, transparent, var(--color-pumpkin), transparent)',
                marginTop: '2rem'
              }} />
            </div>

            <div className="space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                A maker at heart, she embraces AI as part of the process.
              </p><br></br>
              
              <p className="text-body text-lg lg:text-xl leading-relaxed font-medium">
                She can vibe code a prototype in hours, but cares most about what happens after the demo, like adoption, quality, and maintenance.
              </p><br></br>
              </div>


            

            <p className="text-body text-lg lg:text-xl leading-relaxed">
              After a decade in product work, crafting content, platforms, processes, and learning experiences for organisations like Google, PwC, Coca-Cola, Unilever, and Mastercard she knows what works. Where people lean in or when people tune out.
            </p>

            <p style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem 2rem", paddingTop: "1rem" }}>
              <Link href="/about" className="pg-more-link">More about Megan →</Link>
              <Link href="/cv" className="pg-more-link">Read the CV →</Link>
            </p>
            <p className="text-body" style={{ fontSize: "0.9rem", display: "flex", flexWrap: "wrap", gap: "0.25rem 1rem" }} data-track-location="home_about">
              <span>{PERSON.handle} on</span>
              {PRIMARY_PROFILES.map((profile) => (
                <a key={profile.id} href={profile.href} rel="me noopener" target="_blank" data-social={profile.id} style={{ color: "#8a3a05", textDecoration: "underline", textUnderlineOffset: "0.2em" }}>
                  {profile.label}
                </a>
              ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
