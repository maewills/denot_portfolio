"use client";

import { useRef, useEffect } from "react";

export function WhatWeDo() {
  const sectionRef = useRef<HTMLElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const colorPanelRef = useRef<HTMLDivElement>(null);

  const text = "What we do * Not just products";
  const chars = text.split("");

  useEffect(() => {
    // Stop animation after 3 iterations and show all letters
    const charElements = document.querySelectorAll('.char');
    charElements.forEach((char) => {
      let iterations = 0;
      const handleAnimationIteration = () => {
        iterations++;
        if (iterations >= 3) {
          // Move to final position and stop animation
          const charElement = char as HTMLElement;
          const offset = getComputedStyle(charElement).getPropertyValue('--offset');
          charElement.style.animation = 'none';
          charElement.style.offsetDistance = `calc(${offset} + 24rem)`;
        }
      };
      (char as HTMLElement).addEventListener('animationiteration', handleAnimationIteration);
      
      return () => {
        (char as HTMLElement).removeEventListener('animationiteration', handleAnimationIteration);
      };
    });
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
        
        {/* Left Side - 2/3 - Skellington with Animated Text */}
        <div className="relative overflow-hidden bg-gradient-to-br from-paper-dark to-paper lg:col-span-2">
          {/* Skelington Image */}
          <div ref={ghostRef} className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/4">
            <img 
              src="/skelington 1.png"
              alt="Skelington illustration"
              className="w-64 h-80 lg:w-80 lg:h-96 object-contain"
              style={{ filter: "brightness(0) saturate(100%) invert(0%)" }}
            />
          </div>
          
          {/* Animated Text using manual character splitting */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative" style={{ 
              width: "515px", 
              height: "168px"
            }}>
              <h2 
                className="font-mono text-2xl lg:text-3xl uppercase"
                style={{ 
                  fontFamily: "Inconsolata, monospace",
                  color: "var(--color-ink)",
                  textTransform: "uppercase"
                }}
              >
                {chars.map((char, index) => (
                  <span
                    key={index}
                    className="char"
                    style={{
                      "--char-index": index,
                      "--char-total": chars.length,
                      "--offset": `calc(${index} * 1rem)`,
                      "--delay": `calc(${index} * 30ms)`,
                      offsetPath: "path('M.4 84.1s127.4 188 267.7 0 247.3 0 247.3 0')",
                      offsetDistance: `calc(${index} * 1rem)`,
                      position: "absolute",
                      animation: "move 1500ms infinite alternate forwards var(--delay, 0ms)"
                    } as React.CSSProperties}
                  >
                    {char === " " ? "\u00A0" : char}
                  </span>
                ))}
              </h2>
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
