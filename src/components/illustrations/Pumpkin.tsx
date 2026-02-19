import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

export function Pumpkin({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 85"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Stem */}
      <path
        d="M40 12 C40 7 44 4 47 6 C49 8 47 12 43 12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Leaf */}
      <path
        d="M40 12 C37 8 32 8 30 11 C33 11 37 12 40 12"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Main body */}
      <path
        d="M26 20 C18 23 12 32 12 44 C12 58 20 70 40 70
           C60 70 68 58 68 44 C68 32 62 23 54 20
           C48 17 32 17 26 20 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Body ribs */}
      <path
        d="M28 20 C25 32 25 56 28 69"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M52 20 C55 32 55 56 52 69"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.4"
      />
      {/* Left eye - diamond */}
      <path
        d="M22 38 L28 32 L34 38 L28 44 Z"
        fill="currentColor"
      />
      {/* Right eye - diamond */}
      <path
        d="M46 38 L52 32 L58 38 L52 44 Z"
        fill="currentColor"
      />
      {/* Nose triangle */}
      <path d="M38 47 L40 43 L42 47 Z" fill="currentColor" />
      {/* Jagged smile */}
      <path
        d="M18 55 L24 50 L29 55 L33 51 L37 56 L40 53
           L43 56 L47 51 L51 55 L56 50 L62 55"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
