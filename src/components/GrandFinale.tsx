"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function GrandFinale() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Simple fade-in animation
      const elements = containerRef.current?.querySelectorAll(".finale-element");
      if (elements) {
        gsap.from(elements, {
          opacity: 0,
          y: 30,
          duration: 1,
          stagger: 0.1,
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

  const finaleText = "CREATIVE CODE".split("");

  return (
    <section
      ref={sectionRef}
      className="section min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* Subtle background */}
      <div className="absolute inset-0 opacity-5">
        <div className="h-full w-full" style={{
          backgroundImage: `
            radial-gradient(circle at center, 
            rgba(196, 82, 10, 0.1) 0%, 
            rgba(122, 74, 175, 0.05) 30%, 
            rgba(212, 184, 96, 0.03) 60%, 
            transparent 100%)
          `
        }} />
      </div>

      {/* Main content */}
      <div ref={containerRef} className="container relative z-10 text-center">
        {/* Animated headline */}
        <div className="mb-16">
          <h1 className="text-display text-6xl lg:text-8xl mb-8">
            {finaleText.map((char, i) => (
              <span
                key={i}
                className="finale-element inline-block"
                style={{
                  color: i % 3 === 0 ? 'var(--color-pumpkin)' : i % 3 === 1 ? 'var(--color-purple)' : 'var(--color-ink)',
                }}
              >
                {char === ' ' ? '\u00A0' : char}
              </span>
            ))}
          </h1>
          
          <p className="finale-element text-body text-2xl lg:text-3xl max-w-3xl mx-auto">
            Where <span className="text-pumpkin font-medium">innovation</span> meets{" "}
            <span className="text-purple font-medium">imagination</span> meets{" "}
            <span className="text-moon font-medium">execution</span>
          </p>
        </div>

        {/* Showcase cards */}
        <div className="finale-element grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {[
            { title: "GSAP", desc: "Advanced Animation", icon: "⚡", color: "var(--color-pumpkin)" },
            { title: "WebGL", desc: "3D Graphics", icon: "🎮", color: "var(--color-purple)" },
            { title: "Creative", desc: "Interactive Art", icon: "🎨", color: "var(--color-moon)" }
          ].map((item, i) => (
            <div
              key={i}
              className="vintage-card p-8 text-center"
              style={{
                borderColor: item.color,
              }}
            >
              <div className="text-4xl mb-4">{item.icon}</div>
              <h3 className="text-display text-xl mb-2" style={{ color: item.color }}>
                {item.title}
              </h3>
              <p className="text-body">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Call to action */}
        <div className="finale-element">
          <div className="vintage-card p-12">
            <h2 className="text-display text-3xl mb-8">
              Ready to
              <br />
              <span className="text-pumpkin">Create Magic?</span>
            </h2>
            
            <div className="flex justify-center gap-8">
              <button className="btn btn-primary btn-large">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "rgba(242,228,196,0.55)" }} />
                Start Project
              </button>
              <button className="btn btn-secondary btn-large btn-arrow">
                View Work
              </button>
            </div>
            
            <div className="mt-8 flex justify-center gap-4">
              <div className="w-16 h-px bg-pumpkin" />
              <span className="text-caption">Featured on GSAP.com</span>
              <div className="w-16 h-px bg-purple" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
