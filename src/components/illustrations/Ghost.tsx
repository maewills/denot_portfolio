import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

export function Ghost({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Body */}
      <path
        d="M14 46 C14 24 24 10 40 10 C56 10 66 24 66 46 L66 78
           C66 78 60 72 54 76 C48 80 44 81 40 79
           C36 77 32 80 26 76 C20 72 14 78 14 78 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Left eye */}
      <ellipse cx="30" cy="48" rx="4" ry="4.5" fill="currentColor" />
      {/* Right eye */}
      <ellipse cx="50" cy="48" rx="4" ry="4.5" fill="currentColor" />
      {/* Smile */}
      <path
        d="M32 60 Q40 67 48 60"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Wisp top */}
      <path
        d="M40 10 C40 6 43 3 46 5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}
