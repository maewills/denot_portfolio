"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

export function MoonFade() {
  const moonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Moon fade timeout - completely separate from GSAP
    const moonFadeTimeout = setTimeout(() => {
      if (moonRef.current) {
        moonRef.current.style.opacity = '0';
      }
    }, 1500);

    return () => {
      clearTimeout(moonFadeTimeout);
    };
  }, []);

  return (
    <div
      ref={moonRef}
      className="absolute left-1/2 -translate-x-1/2 pointer-events-none z-10"
      style={{
        top: '15%',
        opacity: 0.85,
        filter: 'drop-shadow(0 0 30px rgba(255, 255, 255, 1)) drop-shadow(0 0 60px rgba(255, 255, 255, 0.6)) drop-shadow(0 0 90px rgba(255, 255, 255, 0.3))',
        transition: 'opacity 1.3s ease-in-out',
      }}
    >
      <Image
        src="/moon.png"
        alt="Moon"
        width={200}
        height={200}
        className="w-32 h-32 lg:w-48 lg:h-48 object-contain"
        style={{
          filter: 'brightness(1.5) contrast(1.3) saturate(1.2)',
        }}
      />
    </div>
  );
}
