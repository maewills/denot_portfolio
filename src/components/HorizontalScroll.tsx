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
    <>
      {/* Journey Header Section */}
      <section 
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
        style={{ 
          backgroundColor: "var(--color-paper)",
          borderTop: "1px solid var(--color-rule)",
          borderBottom: "1px solid var(--color-rule)",
        }}
      >
        <div className="text-center z-10 max-w-4xl mx-auto px-8">
          <p className="text-caption mb-8 tracking-widest uppercase text-ash">
            ✦ Journey ✦
          </p>
          <h2 className="text-display text-6xl lg:text-8xl font-black mb-8" style={{ 
            color: "var(--color-ink)", 
            lineHeight: 1.1,
            letterSpacing: '-0.02em'
          }}>
            A path through colors and concepts.
          </h2>
          <p className="text-body text-xl lg:text-2xl text-charcoal max-w-2xl mx-auto">
            Scroll horizontally to explore our creative spectrum.
          </p>
        </div>
      </section>

      {/* Horizontal Scroll Section */}
      <section 
        ref={containerRef}
        className="relative min-h-screen overflow-hidden"
        style={{ 
          backgroundColor: "var(--color-paper)",
          borderBottom: "1px solid var(--color-rule)",
        }}
      >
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
            {index === 1 ? (
              /* Special typographic slide for Creation */
              <div className="absolute inset-0 flex items-start justify-start pt-20 pl-4 z-10">
                <div className="text-left" style={{ maxWidth: '98%' }}>
                  <h1 
                    className="text-display font-black leading-none"
                    style={{
                      fontSize: 'clamp(8rem, 20vw, 16rem)',
                      color: 'white',
                      letterSpacing: '-0.04em',
                      textTransform: 'uppercase',
                      textShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 80px rgba(255,255,255,0.1)',
                      lineHeight: '0.65',
                      marginBottom: '0.5rem',
                      transform: 'perspective(500px) rotateY(-2deg)',
                      fontWeight: '900'
                    }}
                  >
                    BUILDING
                  </h1>
                  <h1 
                    className="text-display font-black leading-none"
                    style={{
                      fontSize: 'clamp(10rem, 22vw, 18rem)',
                      color: 'white',
                      letterSpacing: '-0.05em',
                      textTransform: 'uppercase',
                      textShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 120px rgba(255,255,255,0.15)',
                      lineHeight: '0.55',
                      marginBottom: '0.25rem',
                      transform: 'perspective(500px) rotateY(2deg)',
                      fontWeight: '900',
                      background: 'linear-gradient(45deg, #ffffff 0%, rgba(255,255,255,0.9) 50%, rgba(255,255,255,0.8) 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text'
                    }}
                  >
                    WORLDS
                  </h1>
                  <h1 
                    className="text-display font-black leading-none"
                    style={{
                      fontSize: 'clamp(6rem, 16vw, 12rem)',
                      color: 'rgba(255,255,255,0.95)',
                      letterSpacing: '-0.03em',
                      textTransform: 'uppercase',
                      textShadow: '0 6px 30px rgba(0,0,0,0.3)',
                      lineHeight: '0.7',
                      transform: 'perspective(500px) rotateY(-1deg)',
                      fontWeight: '800',
                      marginTop: '1rem'
                    }}
                  >
                    TO LOSE
                  </h1>
                  <h1 
                    className="text-display font-black leading-none"
                    style={{
                      fontSize: 'clamp(7rem, 18vw, 14rem)',
                      color: 'rgba(255,255,255,0.85)',
                      letterSpacing: '-0.04em',
                      textTransform: 'uppercase',
                      textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                      lineHeight: '0.65',
                      transform: 'perspective(500px) rotateY(1deg)',
                      fontWeight: '800'
                    }}
                  >
                    YOUR
                  </h1>
                  <h1 
                    className="text-display font-black leading-none"
                    style={{
                      fontSize: 'clamp(7rem, 18vw, 14rem)',
                      color: 'rgba(255,255,255,0.85)',
                      letterSpacing: '-0.04em',
                      textTransform: 'uppercase',
                      textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                      lineHeight: '0.65',
                      transform: 'perspective(500px) rotateY(1deg)',
                      fontWeight: '800'
                    }}
                  >
                    SELF
                  </h1>
                  <h1 
                    className="text-display font-black leading-none"
                    style={{
                      fontSize: 'clamp(7rem, 18vw, 14rem)',
                      color: 'rgba(255,255,255,0.85)',
                      letterSpacing: '-0.04em',
                      textTransform: 'uppercase',
                      textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                      lineHeight: '0.65',
                      transform: 'perspective(500px) rotateY(1deg)',
                      fontWeight: '800'
                    }}
                  >
                    IN
                  </h1>
                </div>
              </div>
            ) : (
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
            )}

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
    </>
  );
}
