"use client";

import { useEffect, useRef, useState } from "react";

export function MoonMinimal({ alt }: { alt: string }) {
  const moonRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(true);
  const fadeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cleanupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Bulletproof fade out function
    const fadeOut = () => {
      if (!moonRef.current) return;

      try {
        // Method 1: Direct CSS transition (most reliable)
        const element = moonRef.current;
        element.style.transition = 'opacity 2s cubic-bezier(0.4, 0, 0.6, 1)';
        element.style.opacity = '0';

        // Method 2: Complete removal after transition
        cleanupTimeoutRef.current = setTimeout(() => {
          if (element && element.parentNode) {
            element.style.visibility = 'hidden';
            element.style.display = 'none';
            setIsVisible(false);
          }
        }, 2100);

      } catch {
        // Method 3: Emergency fallback
        console.warn('Moon fade animation failed, using emergency fallback');
        if (moonRef.current) {
          moonRef.current.style.display = 'none';
          moonRef.current.style.opacity = '0';
          moonRef.current.style.visibility = 'hidden';
          setIsVisible(false);
        }
      }
    };

    // Fade the moon early: visible just long enough to register, then gone
    fadeTimeoutRef.current = setTimeout(fadeOut, 1500);

    return () => {
      if (fadeTimeoutRef.current) {
        clearTimeout(fadeTimeoutRef.current);
      }
      if (cleanupTimeoutRef.current) {
        clearTimeout(cleanupTimeoutRef.current);
      }
    };
  }, []);

  // Don't render if not visible
  if (!isVisible) {
    return null;
  }

  return (
    <div
      ref={moonRef}
      // the opening's moon: not drawn with reduced motion, set by CSS with scripting off (globals.css, entrance.ts)
      className="hero-moon"
      style={{
        position: 'absolute',
        left: '50%',
        top: '15%',
        transform: 'translateX(-50%)',
        opacity: 0.85,
        zIndex: 10,
        filter: 'drop-shadow(0 0 30px rgba(255, 255, 255, 1))',
        WebkitBackfaceVisibility: 'hidden', // Prevent flicker on mobile
        backfaceVisibility: 'hidden',
        willChange: 'opacity', // Optimize for animation
      }}
    >
      <img
        src="/moon.png"
        alt={alt}
        width={200}
        height={200}
        style={{
          width: '160px',
          height: '160px',
          objectFit: 'contain',
          filter: 'brightness(1.5) contrast(1.3) saturate(1.2)',
        }}
      />
    </div>
  );
}
