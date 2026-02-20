import React from "react";

interface IllustrationProps {
  className?: string;
  style?: React.CSSProperties;
}

/* Vintage Halloween black cat — arched back, glowing eyes, curled tail */
export function Cat({ className = "", style }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 120 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {/* Arched back body */}
      <ellipse
        cx="56"
        cy="90"
        rx="30"
        ry="22"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="currentColor"
        fillOpacity="0.07"
      />
      {/* Raised rump hump (arched) */}
      <path
        d="M26 88 C24 70 30 55 46 50 C50 48 52 45 56 42"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Head */}
      <ellipse
        cx="58"
        cy="42"
        rx="20"
        ry="18"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="currentColor"
        fillOpacity="0.07"
      />
      {/* Left ear — tall triangle */}
      <path
        d="M40 32 L34 12 L50 28"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Left ear inner */}
      <path
        d="M40 30 L36 17 L48 28"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.3"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Right ear */}
      <path
        d="M76 32 L83 12 L66 28"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Right ear inner */}
      <path
        d="M75 30 L80 17 L68 28"
        stroke="currentColor"
        strokeWidth="1"
        strokeOpacity="0.3"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Eyes — large, glowing ovals */}
      <ellipse cx="47" cy="40" rx="5.5" ry="6" fill="currentColor" fillOpacity="0.9" />
      <ellipse cx="44.5" cy="38" rx="1.5" ry="1.8" fill="currentColor" fillOpacity="0.15" />
      <ellipse cx="69" cy="40" rx="5.5" ry="6" fill="currentColor" fillOpacity="0.9" />
      <ellipse cx="66.5" cy="38" rx="1.5" ry="1.8" fill="currentColor" fillOpacity="0.15" />
      {/* Slit pupils */}
      <ellipse cx="47" cy="40" rx="1.8" ry="5.5" fill="currentColor" fillOpacity="0.6" />
      <ellipse cx="69" cy="40" rx="1.8" ry="5.5" fill="currentColor" fillOpacity="0.6" />
      {/* Nose — small triangle */}
      <path d="M57 49 L59 46 L61 49 Z" fill="currentColor" fillOpacity="0.8" />
      {/* Mouth */}
      <path
        d="M59 49 L57 52 M59 49 L61 52"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Whiskers left */}
      <path
        d="M20 43 L42 46 M22 49 L42 48"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* Whiskers right */}
      <path
        d="M96 43 L74 46 M94 49 L74 48"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />
      {/* Curled tail — signature Halloween cat */}
      <path
        d="M86 98 C100 88 108 72 98 60 C90 50 78 54 80 64 C82 72 90 70 88 62"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Front paws */}
      <ellipse cx="40" cy="112" rx="8" ry="4" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.05" />
      <ellipse cx="62" cy="112" rx="8" ry="4" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.05" />
      {/* Paw claw lines */}
      <path d="M35 112 L35 116 M40 113 L40 117 M45 112 L45 116" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5" />
      <path d="M57 112 L57 116 M62 113 L62 117 M67 112 L67 116" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeOpacity="0.5" />
      {/* Fur texture marks */}
      <path d="M45 90 L48 85 M52 88 L55 82 M60 90 L62 84" stroke="currentColor" strokeWidth="0.8" strokeLinecap="round" strokeOpacity="0.2" />
    </svg>
  );
}
