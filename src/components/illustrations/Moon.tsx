import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

export function Moon({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Crescent */}
      <path
        d="M50 12 C36 16 26 28 26 44 C26 60 36 72 50 76
           C36 76 18 64 18 44 C18 24 34 8 50 12 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
      {/* Stars */}
      <circle cx="62" cy="20" r="1.5" fill="currentColor" />
      <circle cx="68" cy="36" r="1" fill="currentColor" />
      <circle cx="57" cy="10" r="1" fill="currentColor" />
      <circle cx="66" cy="52" r="1.2" fill="currentColor" />
      {/* Tiny star cross at top */}
      <path
        d="M62 14 L62 18 M60 16 L64 16"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}
