"use client";

import { useState, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

export function TwinklingStars() {
  const [stars, setStars] = useState<Star[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    // Check if mobile
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    // Generate random stars
    const generatedStars: Star[] = [];
    for (let i = 0; i < 80; i++) {
      generatedStars.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: (Math.random() * 3 + 1) * 0.6, // 1px to 4px reduced by 40% = 0.6px to 2.4px
        delay: Math.random() * 2, // 0 to 2 seconds delay
        duration: Math.random() * 1.5 + 0.5, // 0.5 to 2 seconds duration
      });
    }
    setStars(generatedStars);

    // Animate stars on mount only once
    if (!hasAnimated.current) {
      hasAnimated.current = true;
      
      const ctx = gsap.context(() => {
        // Only animate if container exists
        if (containerRef.current) {
          // Set initial opacity to ensure fade works on mobile
          gsap.set(containerRef.current, { opacity: 0.8 });
          
          // Fade out with mobile-optimized timing
          gsap.to(containerRef.current, {
            opacity: 0,
            duration: 0.8,
            delay: 0.5,
            ease: "power2.out",
            force3D: true, // Force GPU acceleration on mobile
            onComplete: () => {
              // Don't remove background - just ensure it's fully transparent
              if (containerRef.current) {
                gsap.set(containerRef.current, { opacity: 0, visibility: 'hidden' });
              }
            }
          });

          // Animate individual stars immediately
          const starElements = containerRef.current.querySelectorAll('.star');
          gsap.from(starElements, {
            opacity: 0,
            scale: 0,
            duration: 0.5,
            stagger: {
              each: 0.02,
              from: "random"
            },
            ease: "back.out(1.7)",
          });
        }
      }, containerRef);

      return () => ctx.revert();
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{
        background: "radial-gradient(circle at center, rgba(61, 29, 92, 0.05) 0%, rgba(21, 12, 42, 0.02) 100%)",
      }}
    >
      {stars.map((star) => (
        <div
          key={star.id}
          className="star absolute rounded-full"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            backgroundColor: "white",
            boxShadow: `0 0 ${star.size * 4}px rgba(255, 255, 255, 1), 0 0 ${star.size * 8}px rgba(255, 255, 255, 0.5)`,
            animation: `twinkle ${star.duration}s ${star.delay}s infinite ease-in-out`,
          }}
        />
      ))}
      
      <style jsx>{`
        @keyframes twinkle {
          0%, 100% {
            opacity: 0.6;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.3);
          }
        }
      `}</style>
    </div>
  );
}
