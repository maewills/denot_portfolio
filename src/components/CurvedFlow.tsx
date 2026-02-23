"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function CurvedFlow() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Create meandering path animation
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1,
          onUpdate: (self) => {
            setScrollProgress(self.progress);
          }
        }
      });

      // Curved path elements
      const pathElements = containerRef.current?.querySelectorAll(".path-element");
      pathElements?.forEach((element, i) => {
        // Create S-curve motion
        tl.to(element, {
          x: Math.sin(i * 0.5 + scrollProgress * Math.PI * 2) * 200,
          y: Math.cos(i * 0.3 + scrollProgress * Math.PI) * 100,
          rotation: Math.sin(scrollProgress * Math.PI * 2 + i) * 45,
          scale: 1 + Math.sin(scrollProgress * Math.PI + i) * 0.3,
          ease: "none"
        }, 0);
      });

      // Content panels that follow the curve
      const panels = containerRef.current?.querySelectorAll(".curve-panel");
      panels?.forEach((panel, i) => {
        tl.to(panel, {
          x: Math.sin(i * 0.7 + scrollProgress * Math.PI * 2) * 150,
          y: Math.cos(i * 0.4 + scrollProgress * Math.PI) * 80,
          rotation: Math.sin(scrollProgress * Math.PI + i * 0.5) * 15,
          ease: "none"
        }, 0);
      });

      // Background curve
      const bgCurve = containerRef.current?.querySelector(".bg-curve");
      if (bgCurve) {
        tl.to(bgCurve, {
          rotation: scrollProgress * 360,
          scale: 1 + scrollProgress * 0.2,
          ease: "none"
        }, 0);
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [scrollProgress]);

  const sections = [
    { title: "Code", desc: "The foundation", color: "var(--color-ink)", icon: "💻" },
    { title: "Motion", desc: "The magic", color: "var(--color-pumpkin)", icon: "✨" },
    { title: "Art", desc: "The expression", color: "var(--color-purple)", icon: "🎨" },
    { title: "Innovation", desc: "The future", color: "var(--color-moon)", icon: "🚀" }
  ];

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen overflow-hidden"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* Animated curved background */}
      <div ref={containerRef} className="absolute inset-0">
        {/* Meandering SVG path */}
        <svg className="bg-curve absolute inset-0 w-full h-full" style={{ opacity: 0.1 }}>
          <defs>
            <linearGradient id="curveGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-pumpkin)" />
              <stop offset="50%" stopColor="var(--color-purple)" />
              <stop offset="100%" stopColor="var(--color-moon)" />
            </linearGradient>
          </defs>
          <path
            d={`M 100,400 Q 400,${200 + scrollProgress * 200} 700,400 T 1300,400`}
            stroke="url(#curveGradient)"
            strokeWidth="3"
            fill="none"
          />
        </svg>

        {/* Floating elements that follow the curve */}
        {sections.map((sectionItem, i) => (
          <div
            key={i}
            className="path-element absolute w-16 h-16 rounded-full flex items-center justify-center text-2xl"
            style={{
              left: `${20 + i * 20}%`,
              top: `${50 + Math.sin(i) * 20}%`,
              backgroundColor: sectionItem.color,
              opacity: 0.8
            }}
          >
            {sectionItem.icon}
          </div>
        ))}

        {/* Content panels */}
        {sections.map((sectionItem, i) => (
          <div
            key={i}
            className="curve-panel absolute vintage-card p-6 max-w-xs"
            style={{
              left: `${15 + i * 22}%`,
              top: `${30 + Math.cos(i) * 15}%`,
              borderColor: sectionItem.color,
              transform: `rotate(${Math.sin(i * 0.5) * 10}deg)`
            }}
          >
            <h3 className="text-display text-xl mb-2" style={{ color: sectionItem.color }}>
              {sectionItem.title}
            </h3>
            <p className="text-body text-sm">{sectionItem.desc}</p>
          </div>
        ))}
      </div>

      {/* Main content */}
      <div className="relative z-10 container h-screen flex items-center justify-center">
        <div className="text-center max-w-4xl">
          <h1 className="text-display text-5xl lg:text-7xl mb-8">
            The Dance of
            <br />
            <span className="text-pumpkin">Creation</span>
          </h1>
          
          <p className="text-body text-xl lg:text-2xl mb-12">
            Watch as ideas meander through space and time
          </p>

          {/* Progress indicator */}
          <div className="relative h-2 bg-paper-dark rounded-full overflow-hidden max-w-md mx-auto">
            <div 
              className="absolute h-full bg-gradient-to-r from-pumpkin via-purple to-moon transition-all duration-100"
              style={{ width: `${scrollProgress * 100}%` }}
            />
            <div 
              className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg transition-all duration-100"
              style={{ left: `${scrollProgress * 100}%`, transform: 'translateX(-50%)' }}
            />
          </div>
          
          <p className="text-caption mt-4">
            Journey Progress: {Math.round(scrollProgress * 100)}%
          </p>
        </div>
      </div>
    </section>
  );
}
