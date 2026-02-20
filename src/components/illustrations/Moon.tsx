import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

/* Vintage Halloween crescent moon — ornate face + halo ring */
export function Moon({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Outer halo ring */}
      <circle
        cx="60"
        cy="60"
        r="52"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeOpacity="0.2"
        strokeDasharray="4 6"
      />
      {/* Crescent body */}
      <path
        d="M76 16 C58 22 44 38 44 60 C44 82 58 98 76 104
           C56 104 30 88 30 60 C30 32 52 12 76 16 Z"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="currentColor"
        fillOpacity="0.1"
      />
      {/* Inner crescent shading */}
      <path
        d="M72 26 C58 34 50 46 50 60 C50 74 58 86 72 94"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Crescent face: closed sleepy eye */}
      <path
        d="M56 52 Q60 48 65 52"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Small nose bump */}
      <path
        d="M59 58 Q60 61 62 58"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        strokeOpacity="0.6"
      />
      {/* Smile */}
      <path
        d="M54 66 Q60 73 66 66"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Stars cluster — right side field */}
      <circle cx="94" cy="26" r="2.2" fill="currentColor" fillOpacity="0.6" />
      <circle cx="102" cy="45" r="1.4" fill="currentColor" fillOpacity="0.5" />
      <circle cx="89" cy="15" r="1.2" fill="currentColor" fillOpacity="0.4" />
      <circle cx="100" cy="66" r="1.8" fill="currentColor" fillOpacity="0.5" />
      <circle cx="106" cy="82" r="1" fill="currentColor" fillOpacity="0.35" />
      <circle cx="92" cy="90" r="1.5" fill="currentColor" fillOpacity="0.4" />
      {/* 4-point star cross (top right) */}
      <path
        d="M96 30 L96 38 M92 34 L100 34"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* 4-point star (bottom right) */}
      <path
        d="M100 74 L100 80 M97 77 L103 77"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      {/* Glimmer dot trail */}
      <circle cx="82" cy="108" r="1" fill="currentColor" fillOpacity="0.3" />
      <circle cx="89" cy="110" r="0.8" fill="currentColor" fillOpacity="0.2" />
    </svg>
  );
}
