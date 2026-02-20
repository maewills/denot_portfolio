import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

/* Vintage 1930s Halloween bat — leathery membrane wings, tiny fangs */
export function Bat({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 100 60"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Left wing membrane */}
      <path
        d="M50 32 C44 28 34 18 18 12 C8 8 4 14 6 22
           C10 24 14 22 18 20 C26 26 36 30 46 34 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.1"
      />
      {/* Left wing finger bones */}
      <path d="M50 32 C42 24 28 14 10 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.5" fill="none" />
      <path d="M48 34 C40 28 30 20 16 16" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.35" fill="none" />
      <path d="M47 36 C42 32 36 28 24 24" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.3" fill="none" />

      {/* Right wing membrane */}
      <path
        d="M50 32 C56 28 66 18 82 12 C92 8 96 14 94 22
           C90 24 86 22 82 20 C74 26 64 30 54 34 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.1"
      />
      {/* Right wing finger bones */}
      <path d="M50 32 C58 24 72 14 90 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.5" fill="none" />
      <path d="M52 34 C60 28 70 20 84 16" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.35" fill="none" />
      <path d="M53 36 C58 32 64 28 76 24" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.3" fill="none" />

      {/* Body */}
      <ellipse cx="50" cy="33" rx="9" ry="7" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.12" />

      {/* Head */}
      <ellipse cx="50" cy="24" rx="7" ry="6" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.12" />

      {/* Ears */}
      <path d="M44 20 L41 12 L48 19" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M56 20 L59 12 L52 19" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />

      {/* Eyes — tiny glowing */}
      <circle cx="46" cy="24" r="2" fill="currentColor" fillOpacity="0.9" />
      <circle cx="54" cy="24" r="2" fill="currentColor" fillOpacity="0.9" />

      {/* Fangs */}
      <path d="M47 30 L46 34 M53 30 L54 34" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.7" />

      {/* Wing hooks/claws */}
      <path d="M6 22 C4 26 5 30 8 28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <path d="M94 22 C96 26 95 30 92 28" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />

      {/* Leg claws */}
      <path d="M46 40 L44 48 M50 40 L50 49 M54 40 L56 48" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.6" />
    </svg>
  );
}
