"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function WebGLShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Simple fade-in for cards
      const cards = containerRef.current?.querySelectorAll(".demo-card");
      if (cards) {
        gsap.from(cards, {
          opacity: 0,
          y: 40,
          duration: 1,
          stagger: 0.15,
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

  const demos = [
    { title: "3D Transform", desc: "Spatial animations", icon: "🎯", color: "var(--color-pumpkin)" },
    { title: "Particle System", desc: "Dynamic effects", icon: "✨", color: "var(--color-purple)" },
    { title: "Motion Path", desc: "Curved trajectories", icon: "🌊", color: "var(--color-moon)" },
    { title: "Shader Effects", desc: "Visual processing", icon: "🔮", color: "var(--color-ink)" }
  ];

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
            radial-gradient(circle at 30% 40%, var(--color-pumpkin) 0%, transparent 50%),
            radial-gradient(circle at 70% 60%, var(--color-purple) 0%, transparent 50%)
          `
        }} />
      </div>

      {/* Main content */}
      <div ref={containerRef} className="container relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-display text-5xl lg:text-7xl mb-8">
            WebGL
            <br />
            <span className="text-pumpkin">Showcase</span>
          </h2>
          <p className="text-body text-xl max-w-2xl mx-auto">
            Interactive 3D experiments powered by GSAP and creative coding
          </p>
        </div>

        {/* Demo Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          {demos.map((demo, index) => (
            <div
              key={index}
              className="demo-card vintage-card p-6 text-center transition-all duration-300 hover:scale-105"
              style={{
                borderColor: demo.color,
              }}
            >
              <div className="text-5xl mb-4">{demo.icon}</div>
              <h3 className="text-display text-xl mb-2" style={{ color: demo.color }}>
                {demo.title}
              </h3>
              <p className="text-body text-sm">{demo.desc}</p>
            </div>
          ))}
        </div>

        {/* Interactive Canvas Area */}
        <div className="vintage-card p-12 max-w-4xl mx-auto text-center">
          <h3 className="text-display text-3xl mb-8">
            Real-time
            <br />
            <span className="text-pumpkin">Interaction</span>
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="w-16 h-16 mx-auto mb-4 rounded-full border-2" style={{ borderColor: "var(--color-pumpkin)" }} />
              <p className="text-body font-medium">Active Demo</p>
            </div>
            <div>
              <div className="w-16 h-16 mx-auto mb-4 rounded-lg border-2" style={{ borderColor: "var(--color-purple)" }} />
              <p className="text-body font-medium">3D Transform</p>
            </div>
            <div>
              <div className="w-16 h-16 mx-auto mb-4 transform rotate-45 border-2" style={{ borderColor: "var(--color-moon)" }} />
              <p className="text-body font-medium">Motion Path</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
