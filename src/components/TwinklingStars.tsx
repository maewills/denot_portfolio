"use client";

import { useState, useEffect, useRef } from "react";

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
  const [isVisible, setIsVisible] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const fadeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cleanupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Generate random stars
    const generatedStars: Star[] = [];
    for (let i = 0; i < 60; i++) { // Reduced star count for mobile performance
      generatedStars.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: (Math.random() * 2 + 1) * 0.5, // Smaller stars for mobile
        delay: Math.random() * 1.5, // Shorter delays
        duration: Math.random() * 1 + 0.5, // Shorter durations
      });
    }
    setStars(generatedStars);

    // Bulletproof fade out function
    const fadeOut = () => {
      if (!containerRef.current) return;

      try {
        // Method 1: Direct CSS transition (most reliable)
        const element = containerRef.current;
        element.style.transition = 'opacity 0.5s ease-out, visibility 0.5s ease-out';
        element.style.opacity = '0';
        element.style.visibility = 'hidden';

        // Method 2: Complete removal after transition
        cleanupTimeoutRef.current = setTimeout(() => {
          if (element && element.parentNode) {
            element.style.display = 'none';
            element.style.pointerEvents = 'none';
            setIsVisible(false);
          }
        }, 600);

      } catch (error) {
        // Method 3: Emergency fallback
        console.warn('Fade animation failed, using emergency fallback');
        if (containerRef.current) {
          containerRef.current.style.display = 'none';
          containerRef.current.style.opacity = '0';
          containerRef.current.style.visibility = 'hidden';
          setIsVisible(false);
        }
      }
    };

    // Start fade immediately on mount (no delay for email links)
    fadeTimeoutRef.current = setTimeout(fadeOut, 800); // Slightly longer to ensure stars appear first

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
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{
        background: "radial-gradient(circle at center, rgba(61, 29, 92, 0.03) 0%, rgba(21, 12, 42, 0.01) 100%)",
        willChange: 'opacity', // Optimize for animation
        WebkitBackfaceVisibility: 'hidden', // Prevent flicker on mobile
        backfaceVisibility: 'hidden',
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
            boxShadow: `0 0 ${star.size * 3}px rgba(255, 255, 255, 0.8), 0 0 ${star.size * 6}px rgba(255, 255, 255, 0.3)`,
            animation: `twinkle ${star.duration}s ${star.delay}s infinite ease-in-out`,
            willChange: 'transform, opacity', // Optimize star animations
          }}
        />
      ))}
      
      <style jsx>{`
        @keyframes twinkle {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.8;
            transform: scale(1.2);
          }
        }
      `}</style>
    </div>
  );
}
