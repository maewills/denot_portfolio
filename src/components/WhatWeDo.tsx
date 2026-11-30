"use client";

import { useRef, useEffect, useState } from "react";

export function WhatWeDo() {
  const sectionRef = useRef<HTMLElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const colorPanelRef = useRef<HTMLDivElement>(null);
  const [slidePosition, setSlidePosition] = useState(0); // 0 = cream visible, 100 = purple visible
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [initialSlidePosition, setInitialSlidePosition] = useState(0);

  const text = "What we do * Not just products";
  const chars = text.split("");

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStartX(e.clientX);
    setInitialSlidePosition(slidePosition);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - dragStartX;
    const sectionWidth = sectionRef.current?.offsetWidth || 1;
    const slideChange = (deltaX / sectionWidth) * 100;
    const newPosition = Math.max(0, Math.min(100, initialSlidePosition - slideChange));
    setSlidePosition(newPosition);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleClick = (direction: 'purple' | 'cream') => {
    if (direction === 'purple') {
      setSlidePosition(100);
    } else {
      setSlidePosition(0);
    }
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => handleMouseMove(e);
    const handleGlobalMouseUp = () => handleMouseUp();

    if (isDragging) {
      document.addEventListener('mousemove', handleGlobalMouseMove);
      document.addEventListener('mouseup', handleGlobalMouseUp);
      document.body.style.cursor = 'grabbing';
    }

    return () => {
      document.removeEventListener('mousemove', handleGlobalMouseMove);
      document.removeEventListener('mouseup', handleGlobalMouseUp);
      document.body.style.cursor = 'default';
    };
  }, [isDragging, dragStartX, initialSlidePosition]);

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
      {/* Side-by-Side Layout with Sliding Panels */}
      <div className="relative grid grid-cols-1 lg:grid-cols-3 h-screen overflow-hidden">
        
        {/* Sliding Container */}
        <div 
          className="absolute inset-0 flex cursor-grab active:cursor-grabbing"
          onMouseDown={handleMouseDown}
          style={{
            transform: `translateX(${(slidePosition - 0) * 0.33}%)`,
            transition: isDragging ? 'none' : 'transform 0.6s var(--ease-smooth)'
          }}
        >
          {/* Left Side - 2/3 - Skellington with Animated Text (Cream) */}
          <div className="relative overflow-hidden bg-gradient-to-br from-paper-dark to-paper lg:col-span-2 min-w-[66.666%]">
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
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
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

          {/* Right Side - 1/3 - Bold Typography (Purple) */}
          <div 
            ref={colorPanelRef}
            className="relative overflow-hidden min-w-[33.333%]"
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

        {/* Pointer pointing to purple side */}
        <div 
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none"
          style={{
            left: `${75 - (slidePosition * 0.25)}%`, // Moves with the slide
            transition: isDragging ? 'none' : 'left 0.6s var(--ease-smooth)'
          }}
        >
          <img 
            src="/pointer.png"
            alt="Pointer indicating purple side"
            className="w-12 h-12 lg:w-16 lg:h-16 object-contain transform rotate-90"
            style={{
              filter: "drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3))"
            }}
          />
        </div>

        {/* Click buttons for quick navigation */}
        <button
          onClick={() => handleClick('cream')}
          className="absolute bottom-8 left-8 z-20 px-4 py-2 bg-paper border-2 border-ink text-ink font-mono text-sm hover:bg-ink hover:text-paper transition-colors duration-300"
        >
          Show Cream
        </button>
        
        <button
          onClick={() => handleClick('purple')}
          className="absolute bottom-8 right-8 z-20 px-4 py-2 bg-purple border-2 border-purple text-white font-mono text-sm hover:bg-purple-light hover:border-purple-light transition-colors duration-300"
        >
          Show Purple
        </button>
      </div>
    </section>
  );
}
