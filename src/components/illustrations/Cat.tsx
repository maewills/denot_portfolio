import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

export function Cat({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 80 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Body */}
      <ellipse
        cx="40"
        cy="66"
        rx="22"
        ry="18"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {/* Head */}
      <ellipse
        cx="40"
        cy="36"
        rx="16"
        ry="14"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      {/* Left ear */}
      <path
        d="M26 27 L20 14 L32 24"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Right ear */}
      <path
        d="M54 27 L60 14 L48 24"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Eyes */}
      <ellipse cx="33" cy="35" rx="3" ry="3.5" fill="currentColor" />
      <ellipse cx="47" cy="35" rx="3" ry="3.5" fill="currentColor" />
      {/* Nose */}
      <path
        d="M39 41 L41 41"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M40 41 L38 44 M40 41 L42 44"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Whiskers left */}
      <path
        d="M24 38 L34 40 M24 42 L34 41"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Whiskers right */}
      <path
        d="M56 38 L46 40 M56 42 L46 41"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* Tail */}
      <path
        d="M62 74 C72 66 76 56 68 48 C64 44 58 48 62 54"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
