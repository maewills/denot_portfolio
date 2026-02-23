"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { Ghost } from "./illustrations/Ghost";

export function WhatWeDo() {
  const sectionRef = useRef<HTMLElement>(null);
  const curvedTextRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const colorPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Animate SVG curved text letter by letter
      const svgTexts = curvedTextRef.current?.querySelectorAll("textPath");
      if (svgTexts) {
        svgTexts.forEach((textPath, textIndex) => {
          const text = textPath.textContent || "";
          const letters = text.split("");
          
          // Clear the original text
          textPath.textContent = "";
          
          // Create individual tspans for each letter
          letters.forEach((letter, i) => {
            const tspan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
            tspan.textContent = letter === " " ? "\u00A0" : letter;
            tspan.style.opacity = "0";
            tspan.style.transform = "scale(0.8)";
            tspan.style.transformOrigin = "center";
            textPath.appendChild(tspan);
            
            // Animate each letter
            gsap.to(tspan, {
              opacity: 1,
              scale: 1,
              duration: 0.6,
              delay: textIndex * 0.3 + i * 0.1,
              ease: "back.out(1.7)",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top 70%",
                once: true,
              },
            });
          });
        });
      }

      // Animate the ghost
      if (ghostRef.current) {
        gsap.from(ghostRef.current, {
          scale: 0.8,
          opacity: 0,
          y: 50,
          duration: 2,
          ease: "power2.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 60%",
            once: true,
          },
        });
      }

      // Animate the color panel
      if (colorPanelRef.current) {
        gsap.from(colorPanelRef.current, {
          scaleX: 0,
          opacity: 0,
          duration: 1.8,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 50%",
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
      className="section min-h-screen relative overflow-hidden"
      style={{ 
        backgroundColor: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        borderBottom: "1px solid var(--color-rule)",
      }}
    >
      {/* Side-by-Side Layout - 2/3 and 1/3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 h-screen">
        
        {/* Left Side - 2/3 - Skellington with Curved Text */}
        <div className="relative overflow-hidden bg-gradient-to-br from-paper-dark to-paper lg:col-span-2">
          {/* Ghost Image */}
          <div ref={ghostRef} className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/4">
            <Ghost 
              className="w-64 h-80 lg:w-80 lg:h-96"
              style={{ color: "var(--color-charcoal)" }}
            />
          </div>
          
          {/* Curved Text Overlay - True Arc */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div ref={curvedTextRef} className="relative w-full max-w-2xl">
              {/* Arc text container - tilted up 30 degrees from right */}
              <svg className="w-full h-96" viewBox="0 0 500 300" style={{ transform: "rotate(-30deg)" }}>
                <defs>
                  <path id="textPath" d="M 50,200 Q 250,50 450,200" fill="none" />
                </defs>
                
                {/* Main heading on arc */}
                <text className="text-display fill-ink" style={{ fontSize: "48px", fontWeight: 300 }}>
                  <textPath href="#textPath" startOffset="50%" textAnchor="middle">
                    What we do * Not just products
                  </textPath>
                </text>
              </svg>
            </div>
          </div>
        </div>

        {/* Right Side - 1/3 - Bold Typography */}
        <div 
          ref={colorPanelRef}
          className="relative overflow-hidden"
          style={{ backgroundColor: "var(--color-purple)" }}
        >
          <div className="h-full w-full flex items-center justify-center p-8">
            <div className="text-center text-white max-w-xs">
              {/* Bold Typography Design */}
              <div className="space-y-6">
                {/* Line 1 - We build */}
                <h1 className="text-display text-4xl lg:text-5xl font-bold leading-tight">
                  WE BUILD
                </h1>
                
                {/* Line 2 - worlds */}
                <h1 className="text-display text-5xl lg:text-6xl font-black leading-none" 
                    style={{ 
                      letterSpacing: "0.05em",
                      textTransform: "uppercase"
                    }}>
                  WORLDS
                </h1>
                
                {/* Line 3 - people */}
                <h1 className="text-display text-4xl lg:text-5xl font-bold leading-tight">
                  PEOPLE
                </h1>
                
                {/* Line 4 - can step into */}
                <div className="relative">
                  <h1 className="text-display text-3xl lg:text-4xl font-bold leading-tight">
                    CAN STEP
                  </h1>
                  <h1 className="text-display text-3xl lg:text-4xl font-bold leading-tight mt-1">
                    INTO
                  </h1>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
