"use client";

import { useEffect, useRef } from "react";

export function MoonMinimal() {
  const moonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Simple fade out after 1 second (0.5s sooner)
    const fadeTimeout = setTimeout(() => {
      if (moonRef.current) {
        moonRef.current.style.opacity = '0';
      }
    }, 1000);

    return () => clearTimeout(fadeTimeout);
  }, []);

  return (
    <div
      ref={moonRef}
      style={{
        position: 'absolute',
        left: '50%',
        top: '15%',
        transform: 'translateX(-50%)',
        opacity: 0.85,
        zIndex: 10,
        filter: 'drop-shadow(0 0 30px rgba(255, 255, 255, 1))',
        transition: 'opacity 1.3s ease-in-out',
      }}
    >
      <img
        src="/moon.png"
        alt="Moon"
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
