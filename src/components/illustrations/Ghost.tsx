import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

/* Vintage 1920s Halloween cartoon ghost — bold ink strokes, expressive face */
export function Ghost({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Main body */}
      <path
        d="M22 82 C22 44 36 10 60 10 C84 10 98 44 98 82
           L98 132 C94 127 88 120 82 128 C76 136 71 124 65 130
           C60 135 56 124 50 130 C44 136 39 125 32 128
           C26 131 22 132 22 132 Z"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="currentColor"
        fillOpacity="0.08"
      />
      {/* Inner cloth fold shading */}
      <path
        d="M42 30 C36 45 32 65 32 90"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.15"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M80 30 C84 45 86 65 86 90"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.15"
        strokeLinecap="round"
        fill="none"
      />
      {/* Left eye */}
      <ellipse cx="43" cy="66" rx="8.5" ry="10" fill="currentColor" fillOpacity="0.9" />
      <ellipse cx="40.5" cy="63.5" rx="2.5" ry="3" fill="currentColor" fillOpacity="0.15" />
      {/* Right eye */}
      <ellipse cx="77" cy="66" rx="8.5" ry="10" fill="currentColor" fillOpacity="0.9" />
      <ellipse cx="74.5" cy="63.5" rx="2.5" ry="3" fill="currentColor" fillOpacity="0.15" />
      {/* Vintage wavy grin */}
      <path
        d="M44 88 Q49 97 56 91 Q59 87 60 93 Q62 99 66 93 Q72 87 78 91 Q83 96 86 88"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Expressive arched brows */}
      <path
        d="M34 55 Q43 47 53 54"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M67 54 Q77 47 87 55"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Wispy tendrils at top */}
      <path
        d="M60 10 C56 4 52 1 57 4 C61 6 57 9 60 10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        strokeOpacity="0.6"
      />
      <path
        d="M60 10 C64 3 68 0 65 4 C62 7 61 9 60 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        strokeOpacity="0.4"
      />
      {/* Floating sparkle dots */}
      <circle cx="108" cy="35" r="2.5" fill="currentColor" fillOpacity="0.45" />
      <circle cx="12" cy="55" r="2" fill="currentColor" fillOpacity="0.35" />
      <circle cx="112" cy="75" r="1.5" fill="currentColor" fillOpacity="0.3" />
      <circle cx="8" cy="90" r="1" fill="currentColor" fillOpacity="0.25" />
      {/* Star accent (left side) */}
      <path
        d="M10 28 L11.5 23 L13 28 L18 29.5 L13 31 L11.5 36 L10 31 L5 29.5 Z"
        fill="currentColor"
        fillOpacity="0.38"
      />
      {/* Star accent (right side) */}
      <path
        d="M108 102 L109 98 L110 102 L114 103 L110 104 L109 108 L108 104 L104 103 Z"
        fill="currentColor"
        fillOpacity="0.32"
      />
    </svg>
  );
}
