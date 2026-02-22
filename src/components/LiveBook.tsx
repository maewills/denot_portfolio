"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { gsap } from "@/lib/gsap";

/* ── Livebook-style page calculation (ported from their calculate.js) ─────────────── */
function calculatePageTurn(
  side: "left" | "right",
  clientX: number,
  clientY: number,
  bookWidth: number,
  bookHeight: number,
  progress: number
) {
  const pageWidth = bookWidth / 2;
  const result: any = {};

  // Simulate cursor position based on progress
  const cursorX = side === "right" 
    ? bookWidth - (progress * pageWidth)
    : progress * pageWidth;
  const cursorY = bookHeight / 2;

  // Calculate fold position
  const startX = side === "right" ? bookWidth : 0;
  const startY = cursorY;
  const l = side === "right" ? bookWidth - cursorX : cursorX;

  if (l > cursorY) {
    // Use corner folding logic
    if (side === "right") {
      result.x1 = 0;
      result.y1 = cursorY - l;
      result.x2 = l;
      result.y2 = 0;
      result.x3 = l;
      result.y3 = bookHeight;
      result.x4 = 0;
      result.y4 = bookHeight;
    } else {
      result.x1 = pageWidth - l;
      result.y1 = 0;
      result.x2 = pageWidth;
      result.y2 = 0;
      result.x3 = pageWidth;
      result.y3 = bookHeight;
      result.x4 = pageWidth - l;
      result.y4 = bookHeight;
    }
  } else {
    // Normal folding
    if (side === "right") {
      result.x1 = cursorX;
      result.y1 = 0;
      result.x2 = bookWidth;
      result.y2 = 0;
      result.x3 = bookWidth;
      result.y3 = bookHeight;
      result.x4 = cursorX;
      result.y4 = bookHeight;
    } else {
      result.x1 = pageWidth - cursorX;
      result.y1 = 0;
      result.x2 = pageWidth;
      result.y2 = 0;
      result.x3 = pageWidth;
      result.y3 = bookHeight;
      result.x4 = pageWidth - cursorX;
      result.y4 = bookHeight;
    }
  }

  return result;
}

/* ── Sample pages for demonstration ──────────────────────────────────────────── */
const samplePages = [
  {
    title: "Page 1",
    content: "This is the first page with sample content to demonstrate the livebook page turning effect.",
    color: "#f0ddb0"
  },
  {
    title: "Page 2", 
    content: "This is the second page showing how the clip-path polygon animation works.",
    color: "#f2e4c4"
  },
  {
    title: "Page 3",
    content: "Third page demonstrating the realistic paper curl and shadow effects.",
    color: "#e8ceaa"
  },
  {
    title: "Page 4",
    content: "Fourth page showing the complete livebook-style page turning system.",
    color: "#edd5a4"
  }
];

/* ── Page component ───────────────────────────────────────────────────────── */
function Page({ page, isLeft }: { page: typeof samplePages[0]; isLeft: boolean }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center select-none p-8"
      style={{
        background: `linear-gradient(${isLeft ? "135deg" : "225deg"}, ${page.color} 0%, ${page.color}dd 40%, ${page.color}bb 100%)`,
        borderRight: isLeft ? "2px solid rgba(26,15,2,0.18)" : "none",
        borderLeft: !isLeft ? "2px solid rgba(26,15,2,0.18)" : "none",
        boxShadow: isLeft 
          ? "inset -12px 0 30px rgba(26,15,2,0.07)"
          : "inset 12px 0 28px rgba(26,15,2,0.05)",
        overflow: "hidden",
      }}
    >
      {/* Ruled-paper lines */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg,transparent,transparent 29px,rgba(26,15,2,0.04) 30px)",
        }}
      />

      <div className="relative z-10 text-center">
        <h2 style={{ 
          fontFamily:"Georgia, serif", 
          fontSize:"2rem", 
          color:"rgba(26,15,2,0.8)", 
          marginBottom:"1rem",
          letterSpacing:"-0.02em"
        }}>
          {page.title}
        </h2>
        <p style={{ 
          fontFamily:"Georgia, serif", 
          fontSize:"1rem", 
          color:"rgba(26,15,2,0.6)", 
          lineHeight:1.6,
          maxWidth:"300px"
        }}>
          {page.content}
        </p>
      </div>

      {/* Page number */}
      <div className="absolute bottom-4" style={{
        fontFamily:"Georgia, serif",
        fontSize:"0.8rem",
        color:"rgba(26,15,2,0.4)"
      }}>
        {samplePages.indexOf(page) + 1}
      </div>
    </div>
  );
}

/* ── LiveBook Component ───────────────────────────────────────────────────── */
export function LiveBook() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipping, setFlipping] = useState(false);

  /* Refs for the book and pages */
  const bookRef = useRef<HTMLDivElement>(null);
  const leafRef = useRef<HTMLDivElement>(null);       // turning page
  const leafBackRef = useRef<HTMLDivElement>(null);   // back of turning page
  const shadowRef = useRef<HTMLDivElement>(null);     // dynamic shadow
  const curlRef = useRef<HTMLDivElement>(null);       // page curl effect
  const spineGlowRef = useRef<HTMLDivElement>(null);   // spine lighting

  /* Store current book dimensions */
  const dimRef = useRef({ W: 0, H: 0 });

  useEffect(() => {
    const measure = () => {
      if (!bookRef.current) return;
      dimRef.current = {
        W: bookRef.current.offsetWidth / 2,
        H: bookRef.current.offsetHeight,
      };
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* ── Authentic livebook page turn with clip-path polygons ─────────────────────── */
  const turnPage = useCallback((dir: "next" | "prev") => {
    if (flipping) return;
    setFlipping(true);

    const { W, H } = dimRef.current;
    if (!W || !H || !leafRef.current || !leafBackRef.current || !shadowRef.current || !curlRef.current || !spineGlowRef.current) {
      setFlipping(false);
      return;
    }

    const leaf = leafRef.current;
    const leafBack = leafBackRef.current;
    const shadow = shadowRef.current;
    const curl = curlRef.current;
    const spineGlow = spineGlowRef.current;

    const nextIdx = dir === "next" 
      ? (currentIdx + 1) % samplePages.length
      : (currentIdx - 1 + samplePages.length) % samplePages.length;

    /* ── NEXT: Right page folds left with authentic livebook animation ──────── */
    if (dir === "next") {
      // Initial setup - full page visible
      gsap.set(leaf, {
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        opacity: 1,
        transform: "rotateY(0deg)",
        transformOrigin: "left center",
        zIndex: 5,
      });
      gsap.set(leafBack, {
        clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`,
        opacity: 0,
        transform: "rotateY(180deg)",
        transformOrigin: "left center",
        zIndex: 6,
      });
      gsap.set(shadow, { opacity: 0, zIndex: 4 });
      gsap.set(curl, { opacity: 0, zIndex: 3 });
      gsap.set(spineGlow, { opacity: 0, zIndex: 9 });

      const tl = gsap.timeline({
        onComplete: () => {
          setCurrentIdx(nextIdx);
          // Reset states
          gsap.set(leaf, { 
            clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`, 
            opacity: 1,
            transform: "rotateY(0deg)",
            zIndex: 5,
          });
          gsap.set(leafBack, { 
            clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`, 
            opacity: 0,
            transform: "rotateY(180deg)",
            zIndex: 6,
          });
          gsap.set([shadow, curl, spineGlow], { opacity: 0 });
          setFlipping(false);
        },
      });

      // Phase 1: Page starts to fold - authentic livebook polygon deformation
      tl.to(leaf, {
        duration: 1.0,
        ease: "power2.inOut",
        onUpdate: function() {
          const progress = this.progress();
          
          // Use authentic livebook calculation
          const calc = calculatePageTurn("right", 0, 0, W * 2, H, progress);
          
          leaf.style.clipPath = `polygon(
            ${calc.x1}px ${calc.y1}px, 
            ${calc.x2}px ${calc.y2}px, 
            ${calc.x3}px ${calc.y3}px, 
            ${calc.x4}px ${calc.y4}px
          )`;
          
          // Dynamic shadow that follows the fold
          const shadowIntensity = Math.sin(progress * Math.PI) * 0.4;
          const shadowX = -progress * 20;
          gsap.set(shadow, {
            opacity: shadowIntensity,
            transform: `translateX(${shadowX}px)`,
            background: `linear-gradient(to right, rgba(0,0,0,${shadowIntensity}) 0%, transparent 60px)`,
          });

          // Page curl highlight
          const curlOpacity = Math.sin(progress * Math.PI * 0.8) * 0.5;
          gsap.set(curl, {
            opacity: curlOpacity,
            transform: `translateX(${-15 - progress * 10}px)`,
            background: `linear-gradient(to right, rgba(255,255,255,${curlOpacity}) 0%, transparent 40px)`,
          });

          // Spine lighting
          const glowIntensity = Math.sin(progress * Math.PI) * 0.7;
          gsap.set(spineGlow, {
            opacity: glowIntensity,
            filter: `blur(${3 - progress * 2}px) brightness(${1.2 + progress * 0.3})`,
          });
        },
      })

      // Phase 2: Back face reveals
      .to(leafBack, {
        duration: 0.7,
        ease: "power2.out",
        opacity: 1,
        onUpdate: function() {
          const progress = this.progress();
          
          // Mirror calculation for back face
          const calc = calculatePageTurn("left", 0, 0, W * 2, H, 1 - progress);
          
          leafBack.style.clipPath = `polygon(
            ${calc.x1}px ${calc.y1}px, 
            ${calc.x2}px ${calc.y2}px, 
            ${calc.x3}px ${calc.y3}px, 
            ${calc.x4}px ${calc.y4}px
          )`;
          
          // Spine glow continues
          const glowIntensity = Math.sin((1 - progress) * Math.PI) * 0.7;
          gsap.set(spineGlow, {
            opacity: glowIntensity,
            filter: `blur(${3 - (1 - progress) * 2}px) brightness(${1.2 + (1 - progress) * 0.3})`,
          });
        },
      }, "-=0.5")

      // Phase 3: Settle
      .to(leaf, {
        duration: 0.2,
        ease: "power1.in",
        clipPath: `polygon(0px 0px, 0px 0px, 0px ${H}px, 0px ${H}px)`,
        transform: "rotateY(-90deg)",
      }, "-=0.1");
    }

    /* ── PREV: Left page unfolds right with reverse livebook animation ───────────── */
    else {
      // Initial setup for reverse
      gsap.set(leaf, {
        clipPath: `polygon(0px 0px, 0px 0px, 0px ${H}px, 0px ${H}px)`,
        opacity: 1,
        transform: "rotateY(-90deg)",
        transformOrigin: "left center",
        zIndex: 5,
      });
      gsap.set(leafBack, {
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        opacity: 1,
        transform: "rotateY(-95deg)",
        transformOrigin: "left center",
        zIndex: 6,
      });
      gsap.set([shadow, curl, spineGlow], { opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setCurrentIdx(nextIdx);
          gsap.set(leaf, { 
            clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`, 
            opacity: 1,
            transform: "rotateY(0deg)",
            zIndex: 5,
          });
          gsap.set(leafBack, { 
            clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`, 
            opacity: 0,
            transform: "rotateY(180deg)",
            zIndex: 6,
          });
          gsap.set([shadow, curl, spineGlow], { opacity: 0 });
          setFlipping(false);
        },
      });

      // Phase 1: Back face folds away
      tl.to(leafBack, {
        duration: 0.7,
        ease: "power2.inOut",
        opacity: 0,
        onUpdate: function() {
          const progress = this.progress();
          
          const calc = calculatePageTurn("left", 0, 0, W * 2, H, progress);
          
          leafBack.style.clipPath = `polygon(
            ${calc.x1}px ${calc.y1}px, 
            ${calc.x2}px ${calc.y2}px, 
            ${calc.x3}px ${calc.y3}px, 
            ${calc.x4}px ${calc.y4}px
          )`;
          
          const glowIntensity = Math.sin(progress * Math.PI) * 0.7;
          gsap.set(spineGlow, {
            opacity: glowIntensity,
            filter: `blur(${3 - progress * 2}px) brightness(${1.2 + progress * 0.3})`,
          });
        },
      })

      // Phase 2: Page unfolds
      .to(leaf, {
        duration: 1.0,
        ease: "power2.inOut",
        onUpdate: function() {
          const progress = this.progress();
          
          const calc = calculatePageTurn("right", 0, 0, W * 2, H, 1 - progress);
          
          leaf.style.clipPath = `polygon(
            ${calc.x1}px ${calc.y1}px, 
            ${calc.x2}px ${calc.y2}px, 
            ${calc.x3}px ${calc.y3}px, 
            ${calc.x4}px ${calc.y4}px
          )`;
          
          const shadowIntensity = Math.sin((1 - progress) * Math.PI) * 0.4;
          const shadowX = -(1 - progress) * 20;
          gsap.set(shadow, {
            opacity: shadowIntensity,
            transform: `translateX(${shadowX}px)`,
          });
        },
      }, "-=0.5")

      // Phase 3: Final settle
      .to(leaf, {
        duration: 0.15,
        ease: "power1.out",
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        transform: "rotateY(0deg)",
      });
    }
  }, [flipping, currentIdx]);

  /* Keyboard nav */
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") turnPage("next");
      if (e.key === "ArrowLeft")  turnPage("prev");
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [turnPage]);

  /* Drag / swipe on the book itself */
  useEffect(() => {
    const book = bookRef.current;
    if (!book) return;
    let startX = 0;
    const onDown = (e: PointerEvent) => { startX = e.clientX; };
    const onUp   = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 40) turnPage(dx < 0 ? "next" : "prev");
    };
    book.addEventListener("pointerdown", onDown);
    book.addEventListener("pointerup",   onUp);
    return () => {
      book.removeEventListener("pointerdown", onDown);
      book.removeEventListener("pointerup",   onUp);
    };
  }, [turnPage]);

  const curPage = samplePages[currentIdx];
  const nextPage = samplePages[(currentIdx + 1) % samplePages.length];

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
          LiveBook Page Turn Demo
        </h1>
        <p className="text-center mb-8 text-gray-600">
          Use arrow keys or drag to turn pages. This demonstrates the authentic livebook clip-path polygon approach.
        </p>

        {/* ── THE BOOK with authentic livebook page turn system ──────────────────────── */}
        <div
          ref={bookRef}
          className="relative w-full mx-auto bg-white"
          style={{
            maxWidth: "800px",
            aspectRatio: "16 / 9",
            boxShadow:
              "0 20px 60px rgba(0,0,0,0.15)," +
              "0 0 0 1px rgba(0,0,0,0.1)," +
              "inset 0 0 60px rgba(0,0,0,0.05)",
            borderRadius: "4px",
            overflow: "hidden",
            perspective: "1200px",
            transformStyle: "preserve-3d",
          }}
        >
          {/* ── STATIC left page: always current page ── */}
          <div className="absolute" style={{ 
            left:0, top:0, width:"50%", height:"100%", zIndex:1,
            transformStyle: "preserve-3d",
          }}>
            <Page page={curPage} isLeft={true} />
          </div>

          {/* ── STATIC right page: NEXT page (revealed by flip) ── */}
          <div className="absolute" style={{ 
            left:"50%", top:0, width:"50%", height:"100%", zIndex:2,
            transformStyle: "preserve-3d",
          }}>
            <Page page={nextPage} isLeft={false} />
          </div>

          {/* ── DYNAMIC PAGE SHADOW: follows the page curl ─────────────────────── */}
          <div
            ref={shadowRef}
            className="absolute top-0 bottom-0 pointer-events-none"
            style={{
              left:"50%", width:"60px", zIndex:4,
              transformOrigin: "left center",
              opacity: 0,
            }}
          />

          {/* ── PAGE CURL EFFECT: realistic paper curling ─────────────────────── */}
          <div
            ref={curlRef}
            className="absolute top-0 bottom-0 pointer-events-none"
            style={{
              left:"50%", width:"40px", zIndex:3,
              transformOrigin: "left center",
              opacity: 0,
            }}
          />

          {/* ── FRONT PAGE: current page with clip-path ───────────────── */}
          <div
            ref={leafRef}
            className="absolute"
            style={{ 
              left:"50%", top:0, width:"50%", height:"100%", zIndex:5,
              transformStyle: "preserve-3d",
              transformOrigin: "left center",
              backfaceVisibility: "hidden",
            }}
          >
            <Page page={curPage} isLeft={false} />
          </div>

          {/* ── BACK PAGE: next page with clip-path ─────────────────────── */}
          <div
            ref={leafBackRef}
            className="absolute"
            style={{
              left:0, top:0, width:"50%", height:"100%",
              zIndex:6, opacity: 0,
              transformStyle: "preserve-3d",
              transformOrigin: "left center",
              backfaceVisibility: "hidden",
            }}
          >
            <Page page={nextPage} isLeft={true} />
          </div>

          {/* ── Book spine with realistic lighting ─────────────────────── */}
          <div className="absolute top-0 bottom-0 pointer-events-none" style={{
            left:"calc(50% - 3px)", width:"6px", zIndex:8,
            background: "linear-gradient(180deg, rgba(0,0,0,0.4) 0%, rgba(0,0,0,0.2) 50%, rgba(0,0,0,0.4) 100%)",
            boxShadow: "0 0 12px rgba(0,0,0,0.4), inset 0 0 4px rgba(0,0,0,0.3)",
          }} />

          {/* ── Animated spine lighting ─────────────────────────── */}
          <div
            ref={spineGlowRef}
            className="absolute top-0 bottom-0 pointer-events-none"
            style={{
              left:"calc(50% - 30px)", width:"60px", zIndex:9,
              background: "linear-gradient(90deg, transparent, rgba(255,248,220,0.7), rgba(255,245,200,0.5), transparent)",
              opacity: 0,
              transformOrigin: "center",
              transform: "scaleX(0)",
              filter: "blur(2px)",
            }}
          />
        </div>

        {/* ── Navigation ────────────────────────────────────────────── */}
        <div className="flex items-center justify-center gap-8 mt-8">
          <button
            onClick={() => turnPage("prev")}
            disabled={flipping}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            ← Previous
          </button>

          <div className="flex items-center gap-2">
            {samplePages.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  if (i === currentIdx || flipping) return;
                  setCurrentIdx(i);
                }}
                className={`w-2 h-2 rounded-full transition-all ${
                  i === currentIdx 
                    ? "bg-blue-500 w-6" 
                    : "bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => turnPage("next")}
            disabled={flipping}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            Next →
          </button>
        </div>

        <p className="text-center mt-4 text-sm text-gray-500">
          Drag pages or use ← → arrow keys to turn
        </p>
      </div>
    </div>
  );
}
