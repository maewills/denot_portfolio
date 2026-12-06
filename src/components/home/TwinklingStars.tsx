"use client";

import { useState, useRef, useSyncExternalStore } from "react";
import { useFadeAway, type FadeAway } from "@/lib/motion/use-fade-away";

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

const STAR_COUNT = 60; // Reduced star count for mobile performance

function generateStars(): Star[] {
  return Array.from({ length: STAR_COUNT }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: (Math.random() * 2 + 1) * 0.5, // Smaller stars for mobile
    delay: Math.random() * 1.5, // Shorter delays
    duration: Math.random() * 1 + 0.5, // Shorter durations
  }));
}

const subscribeNever = () => () => {};

/** The stars show long enough to be seen first, then go quickly. */
const FADING: FadeAway = { after: 800, transition: "opacity 0.5s ease-out, visibility 0.5s ease-out", goneAfter: 600, hideAtOnce: true };

/**
 * The stars over the home page as it opens: a faint wash across the whole
 * window and sixty stars, there for its first second or so, then gone.
 *
 * `data-opening-stars` marks the layer for as long as it is in the page, from
 * the server's drawing of it until script takes it out: a test that compares
 * pictures of the home page waits for it to go first (`starsGone`,
 * e2e/support/visitor.ts).
 */
export function TwinklingStars() {
  // The stars are random, so the server draws none and they appear once hydrated.
  const isClient = useSyncExternalStore(subscribeNever, () => true, () => false);
  const [stars] = useState(generateStars);
  const containerRef = useRef<HTMLDivElement>(null);
  const isVisible = useFadeAway(containerRef, FADING);

  // Don't render if not visible
  if (!isVisible) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-opening-stars=""
      className="fixed inset-0 pointer-events-none z-50"
      style={{
        background: "radial-gradient(circle at center, rgba(61, 29, 92, 0.03) 0%, rgba(21, 12, 42, 0.01) 100%)",
        willChange: 'opacity', // Optimize for animation
        WebkitBackfaceVisibility: 'hidden', // Prevent flicker on mobile
        backfaceVisibility: 'hidden',
      }}
    >
      {isClient && stars.map((star) => (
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
