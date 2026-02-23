"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function HorizontalScroll() {
  const containerRef = useRef<HTMLDivElement>(null);
  const slidesContainerRef = useRef<HTMLDivElement>(null);

  const slides = [
    { color: "var(--color-paper)", title: "Foundation", content: "Where stories begin" },
    { color: "var(--color-purple)", title: "Creation", content: "Building worlds" }
  ];

  useEffect(() => {
    const container = containerRef.current;
    const slidesContainer = slidesContainerRef.current;
    
    if (!container || !slidesContainer) return;

    // Kill any existing ScrollTrigger instances for this component
    ScrollTrigger.getAll().forEach(trigger => {
      if (trigger.trigger === container) {
        trigger.kill();
      }
    });

    // Create the horizontal scrolling animation
    const tl = gsap.to(slidesContainer, {
      x: () => -(slidesContainer.scrollWidth - window.innerWidth),
      ease: "none",
      scrollTrigger: {
        trigger: container,
        start: "top top",
        end: () => `+=${slidesContainer.scrollWidth - window.innerWidth}`,
        scrub: 1,
        pin: true,
        invalidateOnRefresh: true,
        anticipatePin: 1,
      }
    });

    // Cleanup
    return () => {
      tl.kill();
      ScrollTrigger.getAll().forEach(trigger => {
        if (trigger.trigger === container) {
          trigger.kill();
        }
      });
    };
  }, []);

  return (
    <section 
      ref={containerRef}
      className="relative min-h-screen overflow-hidden"
      style={{ 
        backgroundColor: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        borderBottom: "1px solid var(--color-rule)",
      }}
    >
      {/* Header */}
      <div className="absolute top-8 left-8 z-20 max-w-md">
        <p className="text-caption mb-4 tracking-widest uppercase text-ash">
          ✦ Journey ✦
        </p>
        <h2 className="text-display text-4xl lg:text-5xl font-bold" style={{ 
          color: "var(--color-ink)", 
          lineHeight: 1.1 
        }}>
          A path through colors and concepts.
        </h2>
        <p className="text-body mt-4 text-charcoal">
          Scroll horizontally to explore our creative spectrum.
        </p>
      </div>

      {/* Horizontal Slides Container */}
      <div 
        ref={slidesContainerRef}
        className="relative flex h-screen"
        style={{ width: "200vw" }} // 2 slides * 100vw
      >
        {slides.map((slide, index) => (
          <div
            key={index}
            className="relative flex items-center justify-center"
            style={{ 
              width: "100vw",
              height: "100vh",
              backgroundColor: slide.color,
              borderRight: index < slides.length - 1 ? "1px solid var(--color-rule)" : "none"
            }}
          >
            {/* Content */}
            <div className="text-center z-10">
              <div className="space-y-8">
                {/* Slide Number */}
                <div className="text-caption tracking-widest uppercase" style={{
                  color: slide.color === "var(--color-paper)" ? "var(--color-ink)" : "rgba(255,255,255,0.7)"
                }}>
                  Slide {index + 1}
                </div>
                
                {/* Title */}
                <h1 className="text-display text-6xl lg:text-8xl font-black" style={{
                  color: slide.color === "var(--color-paper)" ? "var(--color-ink)" : "white",
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  textShadow: slide.color !== "var(--color-paper)" ? "0 4px 20px rgba(0,0,0,0.3)" : "none"
                }}>
                  {slide.title}
                </h1>
                
                {/* Content */}
                <p className="text-body text-xl lg:text-2xl max-w-md mx-auto" style={{
                  color: slide.color === "var(--color-paper)" ? "var(--color-charcoal)" : "rgba(255,255,255,0.9)"
                }}>
                  {slide.content}
                </p>
              </div>
            </div>

            {/* Decorative Elements */}
            {index % 2 === 0 && (
              <div className="absolute bottom-8 right-8 text-caption tracking-widest uppercase opacity-50" style={{
                color: slide.color === "var(--color-paper)" ? "var(--color-ash)" : "rgba(255,255,255,0.5)"
              }}>
                {index === 0 ? "Begin" : index === 2 ? "Transform" : index === 4 ? "Feel" : ""}
              </div>
            )}

            {index % 2 === 1 && (
              <div className="absolute top-8 right-8 text-caption tracking-widest uppercase opacity-50" style={{
                color: slide.color === "var(--color-paper)" ? "var(--color-ash)" : "rgba(255,255,255,0.5)"
              }}>
                {index === 1 ? "Create" : index === 3 ? "Discover" : index === 5 ? "Explore" : ""}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Progress Indicator */}
      <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-30 flex gap-2">
        {slides.map((_, index) => (
          <div
            key={index}
            className="w-2 h-2 rounded-full bg-ash transition-all duration-300"
            style={{
              backgroundColor: "var(--color-ash)",
              opacity: 0.3
            }}
          />
        ))}
      </div>
    </section>
  );
}
