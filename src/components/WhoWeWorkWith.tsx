"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function WhoWeWorkWith() {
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
          y: 20,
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
      id="who-we-work-with"
      className="section"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      <div className="container container-tight content-left">
        <div ref={contentRef}>
          {/* Section label */}
          <div className="section-label mb-12">
            Who We Work With
          </div>

          {/* Main content */}
          <div className="space-y-8">
            <p className="text-body text-lg lg:text-xl leading-relaxed">
              We collaborate with:
            </p>

            <div ref={listRef} className="space-y-4">
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Independent creators</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Studios and small teams</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">Founders building distinctive products</p>
              </div>
              <div className="flex items-start gap-4">
                <span 
                  className="w-2 h-2 rounded-full flex-shrink-0 mt-2"
                  style={{ backgroundColor: "var(--color-pumpkin)" }}
                />
                <p className="text-body text-lg">People building ideas bigger than a single website</p>
              </div>
            </div>

            <div className="mt-12 space-y-6">
              <p className="text-body text-lg lg:text-xl leading-relaxed">
                If you're creating a brand, a platform, or a cultural concept — we build the digital layer that carries it.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
