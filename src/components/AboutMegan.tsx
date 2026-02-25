"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function AboutMegan() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
          stagger: 0.05,
          duration: 0.6,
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
        backgroundColor: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        borderBottom: "1px solid var(--color-rule)",
      }}
    >
      <div className="container container-tight content-left">
        <div ref={contentRef}>
          {/* Section label */}
          <div className="section-label mb-12">
            About Megan
          </div>

          {/* Main content */}
          <div className="space-y-8">
            <p className="text-body text-lg lg:text-xl leading-relaxed">
              Denot is led by Megan — a product thinker and maker working across strategy, design, and development.
            </p><br></br>

            <p className="text-body text-lg lg:text-xl leading-relaxed">
              Her work spans brand creation, product ecosystems, and digital experience design — shaping not just what gets built, but the story and structure around it.
            </p>

            <p className="text-body text-lg lg:text-xl leading-relaxed">
              She works hands-on across:
            </p>

            <div ref={listRef} className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-8 mt-8">
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Product strategy</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Brand and concept development</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">UX and systems architecture</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Interface design</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Frontend and application development</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">AI-integrated workflows</p>
              </div>
            </div>

            <div className="mt-12 vintage-card p-8 lg:p-12">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                Denot exists because Megan believes digital products should carry both precision and narrative weight.
              </p>
              
              <div className="mt-8 space-y-4">
                <p className="text-display text-xl lg:text-2xl" style={{ color: "var(--color-pumpkin)" }}>
                  Built with care.
                </p>
                <p className="text-display text-xl lg:text-2xl" style={{ color: "var(--color-pumpkin)" }}>
                  Engineered to function.
                </p>
                <p className="text-display text-xl lg:text-2xl" style={{ color: "var(--color-pumpkin)" }}>
                  Designed to leave a mark.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
