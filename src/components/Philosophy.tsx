"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

const CODE_SNIPPETS = ['{motion}', '<canvas>', '3D()', '/* art */', 'render()', 'transform'];

const PRINCIPLES = [
  { text: "Making is the craft.", tech: "Precision Engineering" },
  { text: "Marking is the intention.", tech: "Intentional Design" },
  { text: "Meaning is the outcome.", tech: "Purposeful Creation" }
];

export function Philosophy() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [activePrinciple, setActivePrinciple] = useState(0);
  // Scattered once per mount, not on every render.
  const [codePositions] = useState(() =>
    CODE_SNIPPETS.map(() => ({ left: Math.random() * 80 + 10, top: Math.random() * 80 + 10 }))
  );

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Morphing background shapes
      const shapes = canvasRef.current?.querySelectorAll(".morph-shape");
      if (shapes) {
        shapes.forEach((shape, i) => {
          gsap.to(shape, {
            borderRadius: "random(0%, 50%)",
            scale: "random(0.8, 1.2)",
            rotation: "random(-180, 180)",
            duration: "random(8, 12)",
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
            delay: i * 0.5
          });
        });
      }

      // Principle cards animation
      const cards = canvasRef.current?.querySelectorAll(".principle-card");
      if (cards) {
        gsap.from(cards, {
          opacity: 0,
          y: 100,
          rotationX: -30,
          transformPerspective: 1000,
          stagger: 0.3,
          duration: 1.5,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 60%",
            once: true,
          },
        });
      }

      // Floating code elements
      const codeElements = canvasRef.current?.querySelectorAll(".code-element");
      if (codeElements) {
        codeElements.forEach((element, i) => {
          gsap.to(element, {
            x: "random(-100, 100)",
            y: "random(-50, 50)",
            opacity: "random(0.3, 0.7)",
            duration: "random(6, 10)",
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
            delay: i * 0.3
          });
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="philosophy"
      className="section min-h-screen relative overflow-hidden"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* Animated morphing background */}
      <div ref={canvasRef} className="absolute inset-0 pointer-events-none">
        {PRINCIPLES.map((_, i) => (
          <div
            key={i}
            className="morph-shape absolute rounded-full"
            style={{
              width: `${200 + i * 100}px`,
              height: `${200 + i * 100}px`,
              left: `${20 + i * 25}%`,
              top: `${10 + i * 20}%`,
              background: `radial-gradient(circle, ${['var(--color-pumpkin)', 'var(--color-purple)', 'var(--color-moon)'][i]} 0%, transparent 70%)`,
              opacity: 0.1
            }}
          />
        ))}
        
        {/* Floating code elements */}
        {CODE_SNIPPETS.map((code, i) => (
          <div
            key={i}
            className="code-element absolute font-mono text-xs"
            style={{
              left: `${codePositions[i].left}%`,
              top: `${codePositions[i].top}%`,
              color: "var(--color-ash)",
              opacity: 0.3
            }}
          >
            {code}
          </div>
        ))}
      </div>

      <div className="container relative z-10 py-20">
        {/* Header */}
        <div className="text-center mb-20">
          <h2 className="text-display text-6xl lg:text-8xl mb-8">
            Creative
            <br />
            <span className="text-pumpkin">Philosophy</span>
          </h2>
          <p className="text-body text-xl max-w-3xl mx-auto">
            Where engineering precision meets artistic expression
          </p>
        </div>

        {/* Interactive principle cards */}
        <div className="space-y-12 max-w-4xl mx-auto">
          {PRINCIPLES.map((principle, index) => (
            <div
              key={index}
              className={`principle-card vintage-card p-12 cursor-pointer transition-all duration-500 ${
                activePrinciple === index ? 'scale-105' : 'scale-100'
              }`}
              onMouseEnter={() => setActivePrinciple(index)}
              style={{
                borderColor: activePrinciple === index ? 'var(--color-pumpkin)' : 'var(--color-rule)',
                background: activePrinciple === index 
                  ? 'linear-gradient(135deg, rgba(196, 82, 10, 0.05) 0%, rgba(212, 184, 96, 0.05) 100%)'
                  : 'transparent'
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-display text-3xl lg:text-4xl mb-4">
                    {principle.text}
                  </h3>
                  <p className="text-caption text-lg" style={{ color: "var(--color-pumpkin)" }}>
                    {principle.tech}
                  </p>
                </div>
                
                {/* Animated icon */}
                <div className="w-24 h-24 ml-8">
                  <div 
                    className="w-full h-full rounded-full border-4 transition-all duration-500"
                    style={{
                      borderColor: activePrinciple === index ? 'var(--color-pumpkin)' : 'var(--color-rule)',
                      transform: activePrinciple === index ? 'rotate(180deg)' : 'rotate(0deg)'
                    }}
                  >
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-2xl">
                        {['⚙️', '🎯', '✨'][index]}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive demo area */}
        <div className="mt-20 text-center">
          <div className="vintage-card p-16 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              <div className="h-full w-full bg-gradient-to-br from-pumpkin via-purple to-moon" />
            </div>
            
            <div className="relative z-10">
              <h3 className="text-display text-4xl mb-8">
                Code as
                <br />
                <span className="text-pumpkin">Art</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="group">
                  <div className="text-6xl mb-4 transition-all duration-300 group-hover:scale-125 group-hover:rotate-12">
                    🎨
                  </div>
                  <p className="text-body">Design Systems</p>
                </div>
                <div className="group">
                  <div className="text-6xl mb-4 transition-all duration-300 group-hover:scale-125 group-hover:-rotate-12">
                    ⚡
                  </div>
                  <p className="text-body">Performance</p>
                </div>
                <div className="group">
                  <div className="text-6xl mb-4 transition-all duration-300 group-hover:scale-125 group-hover:rotate-180">
                    🚀
                  </div>
                  <p className="text-body">Innovation</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
