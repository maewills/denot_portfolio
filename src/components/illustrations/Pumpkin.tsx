import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

/* Vintage Halloween jack-o-lantern — ornate ribs, expressive face, leafy stem */
export function Pumpkin({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Stem */}
      <path
        d="M60 16 C60 9 66 5 70 8 C73 11 70 16 65 16"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Leaf + vine */}
      <path
        d="M60 16 C56 10 48 9 45 13 C49 13 55 15 60 16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.1"
      />
      {/* Leaf vein */}
      <path
        d="M60 16 L52 12"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeLinecap="round"
        strokeOpacity="0.4"
      />
      {/* Vine curl */}
      <path
        d="M70 8 C75 5 80 8 78 14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        fill="none"
        strokeOpacity="0.5"
      />

      {/* Main body — large round pumpkin */}
      <path
        d="M34 28 C22 33 14 48 14 64 C14 82 26 102 60 102
           C94 102 106 82 106 64 C106 48 98 33 86 28
           C78 24 42 24 34 28 Z"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.08"
      />
      {/* Body ribs (5 total for realism) */}
      <path d="M36 28 C32 46 32 80 36 101" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.3" fill="none" />
      <path d="M46 24 C42 42 42 82 46 102" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.2" fill="none" />
      <path d="M74 24 C78 42 78 82 74 102" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.2" fill="none" />
      <path d="M84 28 C88 46 88 80 84 101" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.3" fill="none" />

      {/* Left eye — triangular with inner glow */}
      <path d="M28 54 L40 44 L52 54 L40 64 Z" fill="currentColor" fillOpacity="0.9" />
      <path d="M32 54 L40 47 L48 54 L40 61 Z" fill="currentColor" fillOpacity="0.08" />
      {/* Right eye */}
      <path d="M68 54 L80 44 L92 54 L80 64 Z" fill="currentColor" fillOpacity="0.9" />
      <path d="M72 54 L80 47 L88 54 L80 61 Z" fill="currentColor" fillOpacity="0.08" />

      {/* Triangular nose */}
      <path d="M57 70 L60 64 L63 70 Z" fill="currentColor" fillOpacity="0.85" />

      {/* Classic jagged smile */}
      <path
        d="M20 82 L28 74 L34 82 L40 76 L46 84 L52 78
           L60 85 L68 78 L74 84 L80 76 L86 82 L92 74 L100 82"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />

      {/* Inner candle glow hint */}
      <path d="M60 102 C40 100 28 88 24 80" stroke="currentColor" strokeWidth="0.6" strokeOpacity="0.12" strokeLinecap="round" fill="none" />

      {/* Corner star accents */}
      <path d="M12 22 L13 17 L14 22 L19 23 L14 24 L13 29 L12 24 L7 23 Z" fill="currentColor" fillOpacity="0.35" />
      <path d="M106 22 L107 17 L108 22 L113 23 L108 24 L107 29 L106 24 L101 23 Z" fill="currentColor" fillOpacity="0.3" />
    </svg>
  );
}
