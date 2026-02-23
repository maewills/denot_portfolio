"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function MeanderingTimeline() {
  const sectionRef = useRef<HTMLElement>(null);
  const pathRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState(0);

  // Define timeline points outside useEffect to avoid undefined access
  const timelinePoints = [
    { title: "Code", desc: "Foundation", x: 20, y: 50, color: "var(--color-ink)" },
    { title: "Motion", desc: "Animation", x: 35, y: 30, color: "var(--color-pumpkin)" },
    { title: "Art", desc: "Design", x: 50, y: 60, color: "var(--color-purple)" },
    { title: "Innovation", desc: "Future", x: 65, y: 40, color: "var(--color-moon)" }
  ];

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Create meandering timeline
      const sections = pathRef.current?.querySelectorAll(".timeline-section");
      const connector = pathRef.current?.querySelector(".connector-path");
      
      // Animate connector path
      if (connector) {
        gsap.to(connector, {
          strokeDashoffset: 0,
          duration: 3,
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            once: true,
          },
        });
      }

      // Stagger section reveals
      sections?.forEach((section, i) => {
        gsap.from(section, {
          opacity: 0,
          scale: 0.8,
          y: 50,
          duration: 1,
          delay: i * 0.3,
          ease: "back.out(1.7)",
          scrollTrigger: {
            trigger: section,
            start: "top 85%",
            once: true,
          },
        });
      });

      // Floating animation for active section
      const updateActiveSection = () => {
        const scrollY = window.scrollY;
        const windowHeight = window.innerHeight;
        const sectionHeight = sectionRef.current?.offsetHeight || 0;
        const progress = scrollY / (sectionHeight - windowHeight);
        const newActive = Math.floor(progress * 4);
        setActiveSection(Math.min(newActive, 3));
      };

      window.addEventListener('scroll', updateActiveSection);
      updateActiveSection();

      return () => {
        window.removeEventListener('scroll', updateActiveSection);
      };
    }, sectionRef);

    return () => ctx.revert();
  }, [sectionRef]);

  return (
    <section
      ref={sectionRef}
      className="relative min-h-screen overflow-hidden"
      style={{ backgroundColor: "var(--color-paper)" }}
    >
      {/* Meandering path background */}
      <div ref={pathRef} className="absolute inset-0">
        {/* SVG meandering path */}
        <svg className="absolute inset-0 w-full h-full" style={{ opacity: 0.15 }}>
          <defs>
            <linearGradient id="pathGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--color-ink)" />
              <stop offset="33%" stopColor="var(--color-pumpkin)" />
              <stop offset="66%" stopColor="var(--color-purple)" />
              <stop offset="100%" stopColor="var(--color-moon)" />
            </linearGradient>
          </defs>
          
          {/* Complex meandering path */}
          <path
            className="connector-path"
            d="M 100,300 Q 200,200 300,250 T 500,350 Q 600,400 700,300 T 900,250 Q 1000,200 1100,300 T 1300,350"
            stroke="url(#pathGradient)"
            strokeWidth="4"
            fill="none"
            strokeDasharray="1000"
            strokeDashoffset="1000"
            strokeLinecap="round"
          />
          
          {/* Decorative circles at key points */}
          {timelinePoints.map((point, i) => (
            <circle
              key={i}
              cx={`${point.x}%`}
              cy={`${point.y}%`}
              r="8"
              fill={point.color}
              opacity={activeSection === i ? 1 : 0.3}
              className="transition-all duration-300"
            />
          ))}
        </svg>

        {/* Timeline sections */}
        {timelinePoints.map((point, i) => (
          <div
            key={i}
            className="timeline-section absolute vintage-card p-8 max-w-sm"
            style={{
              left: `${point.x}%`,
              top: `${point.y}%`,
              borderColor: point.color,
              transform: `translate(-50%, -50%) scale(${activeSection === i ? 1.1 : 1})`,
              transition: 'all 0.3s ease-out',
              zIndex: activeSection === i ? 10 : 1
            }}
          >
            <div className="text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-full" style={{ backgroundColor: point.color }} />
              <h3 className="text-display text-xl mb-2" style={{ color: point.color }}>
                {point.title}
              </h3>
              <p className="text-body">{point.desc}</p>
            </div>
          </div>
        ))}

        {/* Floating connector lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {timelinePoints.slice(0, -1).map((point, i) => (
            <line
              key={i}
              x1={`${point.x}%`}
              y1={`${point.y}%`}
              x2={`${timelinePoints[i + 1].x}%`}
              y2={`${timelinePoints[i + 1].y}%`}
              stroke="var(--color-rule)"
              strokeWidth="1"
              strokeDasharray="5,5"
              opacity={activeSection === i || activeSection === i + 1 ? 0.5 : 0.2}
              className="transition-all duration-300"
            />
          ))}
        </svg>
      </div>

      {/* Main content */}
      <div className="relative z-20 container h-screen flex items-center justify-center">
        <div className="text-center max-w-4xl">
          <h1 className="text-display text-5xl lg:text-7xl mb-8">
            Meandering
            <br />
            <span className="text-pumpkin">Timeline</span>
          </h1>
          
          <p className="text-body text-xl lg:text-2xl mb-12">
            Watch as ideas dance through space and time
          </p>

          {/* Active section indicator */}
          <div className="vintage-card p-6 inline-block">
            <div className="flex items-center gap-4">
              <div 
                className="w-4 h-4 rounded-full transition-all duration-300"
                style={{ backgroundColor: timelinePoints[activeSection]?.color || 'var(--color-ink)' }}
              />
              <div>
                <h3 className="text-display text-lg" style={{ color: timelinePoints[activeSection]?.color || 'var(--color-ink)' }}>
                  {timelinePoints[activeSection]?.title || 'Code'}
                </h3>
                <p className="text-body text-sm">{timelinePoints[activeSection]?.desc || 'Foundation'}</p>
              </div>
            </div>
          </div>

          {/* Navigation dots */}
          <div className="flex justify-center gap-4 mt-8">
            {timelinePoints.map((point, i) => (
              <button
                key={i}
                className="w-3 h-3 rounded-full transition-all duration-300"
                style={{
                  backgroundColor: activeSection === i ? point?.color || 'var(--color-ink)' : 'var(--color-rule)',
                  transform: activeSection === i ? 'scale(1.5)' : 'scale(1)'
                }}
                onClick={() => {
                  const targetSection = document.querySelector(`.timeline-section:nth-child(${i + 1})`);
                  targetSection?.scrollIntoView({ behavior: 'smooth' });
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
