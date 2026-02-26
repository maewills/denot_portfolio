"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { projects } from "@/data/projects";
import { Project } from "@/types";
import { CaseStudyModal } from "./CaseStudyModal";

/* ── Illustration map ──────────────────────────────────────────────────────── */
const ILLUS: Record<Project["illustration"], [string, string]> = {
  ghost:   ["/ghost%201.png",   "/ghost%202.png"],
  moon:    ["/moon.png",        "/moon.png"],
  cat:     ["/cat%201.png",     "/cat%202.png"],
  pumpkin: ["/pumpkin%201.png", "/pumpkin%202.png"],
  witch:   ["/witch%203.png",   "/witch%203.png"],
  doggo:   ["/doggo%203.png",   "/doggo%203.png"],
  skelington: ["/skellington1.png", "/skellington1.png"],
  alien: ["/alien1.png", "/alien1.png"],
};

/* ── Helpers ───────────────────────────────────────────────────────────────── */
const n = projects.length;
const next = (i: number) => (i + 1) % n;
const prev = (i: number) => (i - 1 + n) % n;

/* ── Left page (illustration) ─────────────────────────────────────────────── */
function LeftPage({ project }: { project: Project }) {
  const [hover, setHover] = useState(false);
  const [src, alt] = ILLUS[project.illustration];
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center select-none"
      style={{
        background: "linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d8bc80 100%)",
        borderRight: "2px solid rgba(26,15,2,0.18)",
        boxShadow: "inset -12px 0 30px rgba(26,15,2,0.07)",
        padding: "2.5rem 2rem",
        overflow: "hidden",
      }}
    >
      {/* Ruled-paper lines faint */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg,transparent,transparent 29px,rgba(26,15,2,0.04) 30px)",
        }}
      />
      {/* Corner marks */}
      {["tl","tr","bl","br"].map(c => (
        <span key={c} className={`book-corner book-corner-${c}`} aria-hidden="true" />
      ))}

      <p className="relative z-10 mb-5 tracking-widest uppercase text-center"
        style={{ fontFamily:"var(--font-sans)", fontSize:"0.6rem", color:"var(--color-pumpkin)", letterSpacing:"0.24em" }}>
        ✦ {String(projects.indexOf(project) + 1).padStart(2,"0")} of {String(n).padStart(2,"0")} ✦
      </p>

      <div
        className="relative z-10 cursor-pointer"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{ transition: "transform 0.5s cubic-bezier(0.16,1,0.3,1)", transform: hover ? "scale(1.07) translateY(-6px)" : "scale(1)" }}
      >
        <Image
          src={hover ? ILLUS[project.illustration][1] : src}
          alt={project.name}
          width={190}
          height={190}
          unoptimized
          priority
          style={{
            objectFit:"contain",
            filter:`drop-shadow(0 ${hover ? 14 : 8}px ${hover ? 30 : 18}px rgba(26,15,2,0.22))`,
            transition:"filter 0.5s",
          }}
        />
      </div>

      <h3 className="relative z-10 text-center mt-5"
        style={{ fontFamily:"var(--font-display)", fontSize:"clamp(2rem,3.5vw,2.8rem)", color:"var(--color-ink)", letterSpacing:"-0.02em", lineHeight:1 }}>
        {project.name}
      </h3>
      <p className="relative z-10 mt-2"
        style={{ fontFamily:"var(--font-sans)", fontSize:"0.68rem", color:"var(--color-ash)", letterSpacing:"0.1em" }}>
        {project.year} · {project.role}
      </p>
    </div>
  );
}

/* ── Right page (details) ─────────────────────────────────────────────────── */
function RightPage({ project, onOpen }: { project: Project; onOpen: (p: Project) => void }) {
  return (
    <div
      className="absolute inset-0 flex flex-col overflow-hidden"
      style={{
        background: "linear-gradient(225deg, #f2e4c4 0%, #edd5a4 55%, #e0c888 100%)",
        boxShadow: "inset 10px 0 28px rgba(26,15,2,0.05)",
        padding: "2.5rem 2.2rem",
        overflow: "hidden",
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "repeating-linear-gradient(0deg,transparent,transparent 29px,rgba(26,15,2,0.035) 30px)",
        }}
      />
      {["tl","tr","bl","br"].map(c => (
        <span key={c} className={`book-corner book-corner-${c}`} aria-hidden="true" />
      ))}

      {/* Page curl hint */}
      <div className="absolute bottom-0 right-0 pointer-events-none" style={{
        width:36, height:36,
        background:"linear-gradient(135deg, transparent 50%, rgba(26,15,2,0.07) 50%)",
      }} />

      <div className="relative z-10 flex flex-col h-full">
        <p className="mb-4" style={{ fontFamily:"var(--font-sans)", fontSize:"0.6rem", color:"var(--color-ash)", letterSpacing:"0.2em", textTransform:"uppercase" }}>— Case Study</p>

        <h4 className="font-display italic mb-4"
          style={{ fontFamily:"var(--font-display)", fontStyle:"italic", fontSize:"clamp(1.1rem,2vw,1.5rem)", color:"var(--color-ink)", lineHeight:1.3 }}>
          &ldquo;{project.tagline}&rdquo;
        </h4>

        <div className="mb-4" style={{ height:1, background:"linear-gradient(90deg,var(--color-rule),transparent)", opacity:0.55 }} />

        <div className="mb-4">
          <p className="mb-1.5" style={{ fontFamily:"var(--font-sans)", fontSize:"0.6rem", color:"var(--color-pumpkin)", letterSpacing:"0.2em", textTransform:"uppercase" }}>The Problem</p>
          <p style={{ fontFamily:"var(--font-sans)", fontSize:"0.82rem", color:"var(--color-charcoal)", lineHeight:1.75 }}>{project.problem}</p>
        </div>

        <div className="mb-4 flex-1">
          <p className="mb-2" style={{ fontFamily:"var(--font-sans)", fontSize:"0.6rem", color:"var(--color-pumpkin)", letterSpacing:"0.2em", textTransform:"uppercase" }}>Outcomes</p>
          <ul className="space-y-1.5">
            {project.outcomes.slice(0,3).map((o,i) => (
              <li key={i} className="flex items-start gap-2" style={{ fontFamily:"var(--font-sans)", fontSize:"0.78rem", color:"var(--color-charcoal)", lineHeight:1.65 }}>
                <span style={{ color:"var(--color-pumpkin)", flexShrink:0, marginTop:"0.15em" }}>✦</span>{o}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-5">
          {project.stack.slice(0,4).map(t => (
            <span key={t} style={{ fontFamily:"var(--font-sans)", fontSize:"0.62rem", color:"var(--color-ash)", border:"1px solid var(--color-rule)", padding:"0.18rem 0.5rem" }}>{t}</span>
          ))}
        </div>

        <button
          onClick={() => onOpen(project)}
          className="w-fit flex items-center gap-2.5 group"
          style={{ fontFamily:"var(--font-sans)", fontSize:"0.78rem", fontWeight:500, color:"var(--color-ink)", background:"none", border:"2px solid var(--color-ink)", padding:"0.6rem 1.3rem", cursor:"pointer", transition:"background 0.22s, color 0.22s" }}
          onMouseEnter={e => { const el = e.currentTarget; el.style.background = "var(--color-ink)"; el.style.color = "var(--color-paper)"; }}
          onMouseLeave={e => { const el = e.currentTarget; el.style.background = "none"; el.style.color = "var(--color-ink)"; }}
        >
          Read full case study
          <span className="group-hover:translate-x-1 transition-transform">→</span>
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/*  The page-turn engine                                                        */
/*                                                                             */
/*  Technique: clip-path polygon interpolation (inspired by livebook)          */
/*  The "leaf" (turning page) lives on the RIGHT half.                         */
/*  Its clip-path polygon shrinks from a full rectangle to a line at the       */
/*  spine as the turn progresses — simulating paper folding.                   */
/*  Simultaneously a mirrored "back face" element expands from the spine       */
/*  on the LEFT half, showing the next illustration.                           */
/* ─────────────────────────────────────────────────────────────────────────── */

export function Projects() {
  const [currentIdx, setCurrentIdx]   = useState(0);
  const [flipping, setFlipping]       = useState(false);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  /* Refs for the enhanced animation system */
  const sectionRef   = useRef<HTMLElement>(null);
  const bookRef      = useRef<HTMLDivElement>(null);
  const leafRef      = useRef<HTMLDivElement>(null);       // front of turning page
  const leafBackRef  = useRef<HTMLDivElement>(null);       // back of turning page
  const shadowRef    = useRef<HTMLDivElement>(null);       // dynamic shadow
  const curlRef      = useRef<HTMLDivElement>(null);       // page curl effect
  const spineGlowRef = useRef<HTMLDivElement>(null);       // spine lighting

  /* Store current book dimensions for calculations */
  const dimRef = useRef({ W: 0, H: 0 });

  useEffect(() => {
    const measure = () => {
      if (!bookRef.current) return;
      dimRef.current = {
        W: bookRef.current.offsetWidth / 2, // half-width (one page)
        H: bookRef.current.offsetHeight,
      };
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  /* Entrance animation */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const ctx = gsap.context(() => {
      gsap.from(".proj-header > *", {
        opacity:0, y:28, stagger:0.1, duration:0.9, ease:"power3.out",
        scrollTrigger:{ trigger:".proj-header", start:"top 86%", once:true },
      });
      gsap.from(bookRef.current, {
        opacity:0, y:50, scale:0.97, duration:1.1, ease:"power3.out",
        scrollTrigger:{ trigger:bookRef.current, start:"top 84%", once:true },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  /* ── Livebook-inspired page turn with clip-path polygons ─────────────────── */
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

    /* ── NEXT: Right page folds left with livebook-style polygon animation ──────── */
    if (dir === "next") {
      // Initial setup
      gsap.set(leaf, {
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        opacity: 1,
        transform: "rotateY(0deg)",
        transformOrigin: "left center",
      });
      gsap.set(leafBack, {
        clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`,
        opacity: 0,
        transform: "rotateY(180deg)",
        transformOrigin: "left center",
      });
      gsap.set(shadow, { opacity: 0, scaleX: 0 });
      gsap.set(curl, { opacity: 0, scaleX: 0 });
      gsap.set(spineGlow, { opacity: 0, scaleX: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setCurrentIdx(next(currentIdx));
          gsap.set(leaf, { 
            clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`, 
            opacity: 1,
            transform: "rotateY(0deg)",
          });
          gsap.set(leafBack, { 
            clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`, 
            opacity: 0,
            transform: "rotateY(180deg)",
          });
          gsap.set([shadow, curl, spineGlow], { opacity: 0, scaleX: 0 });
          setFlipping(false);
        },
      });

      // Phase 1: Page starts to fold - realistic curl with polygon deformation
      tl.to(leaf, {
        duration: 0.8,
        ease: "power2.inOut",
        onUpdate: function() {
          const progress = this.progress();
          
          // Livebook-style polygon calculation for realistic page curl
          const foldProgress = Math.sin(progress * Math.PI * 0.8);
          const curlAmount = foldProgress * 0.3;
          
          // Calculate polygon points for realistic page folding
          const topX = W - (foldProgress * W * 0.95);
          const botX = W - (foldProgress * W * 0.85);
          const midX = W - (foldProgress * W * 0.1);
          const curlTop = Math.sin(foldProgress * Math.PI) * 8;
          const curlBot = Math.sin(foldProgress * Math.PI) * 12;
          
          leaf.style.clipPath = `polygon(
            ${topX}px ${curlTop}px, 
            ${W}px 0px, 
            ${W}px ${H}px, 
            ${botX}px ${H - curlBot}px
          )`;
          
          // Dynamic shadow that follows the curl
          const shadowIntensity = Math.sin(progress * Math.PI) * 0.4;
          const shadowScale = 0.2 + (Math.sin(progress * Math.PI) * 0.8);
          gsap.set(shadow, {
            opacity: shadowIntensity,
            scaleX: shadowScale,
            transform: `translateX(${-progress * 20}px) translateY(${2 + progress * 3}px)`,
            background: `radial-gradient(ellipse at left center, rgba(0,0,0,${shadowIntensity}) 0%, transparent 70%)`,
          });

          // Page curl highlight
          const curlOpacity = Math.sin(progress * Math.PI * 0.9) * 0.5;
          gsap.set(curl, {
            opacity: curlOpacity,
            scaleX: curlAmount,
            transform: `translateX(${-15 - progress * 10}px) rotate(${-progress * 5}deg)`,
            background: `linear-gradient(to right, rgba(255,255,255,${curlOpacity * 0.6}), rgba(255,255,255,${curlOpacity * 0.2}), transparent)`,
          });

          // Spine lighting
          const glowIntensity = Math.sin(progress * Math.PI) * 0.8;
          gsap.set(spineGlow, {
            opacity: glowIntensity,
            scaleX: glowIntensity,
            filter: `blur(${3 - progress * 2}px) brightness(${1.2 + progress * 0.3})`,
          });
        },
      })

      // Phase 2: Back face reveals with matching polygon
      .to(leafBack, {
        duration: 0.6,
        ease: "power2.out",
        opacity: 1,
        transform: "rotateY(-95deg)",
        onUpdate: function() {
          const progress = this.progress();
          
          // Mirror polygon for back face
          const topX = progress * W * 0.95;
          const botX = progress * W * 0.85;
          const midX = progress * W * 0.1;
          const curlTop = Math.sin((1 - progress) * Math.PI) * 6;
          const curlBot = Math.sin((1 - progress) * Math.PI) * 10;
          
          leafBack.style.clipPath = `polygon(
            ${topX}px ${curlTop}px, 
            ${W}px 0px, 
            ${W}px ${H}px, 
            ${botX}px ${H - curlBot}px
          )`;
          
          // Spine glow continues
          const glowIntensity = Math.sin((1 - progress) * Math.PI) * 0.8;
          gsap.set(spineGlow, {
            opacity: glowIntensity,
            filter: `blur(${3 - (1 - progress) * 2}px) brightness(${1.2 + (1 - progress) * 0.3})`,
          });
        },
      }, "-=0.4")

      // Phase 3: Settle with natural easing
      .to(leaf, {
        duration: 0.2,
        ease: "power1.in",
        clipPath: `polygon(0px 0px, 0px 0px, 0px ${H}px, 0px ${H}px)`,
        transform: "rotateY(-90deg)",
      }, "-=0.1");
    }

    /* ── PREV: Left page unfolds right with reverse livebook animation ───────────── */
    else {
      const prevIdx = prev(currentIdx);
      setCurrentIdx(prevIdx);

      // Initial setup for reverse
      gsap.set(leaf, {
        clipPath: `polygon(0px 0px, 0px 0px, 0px ${H}px, 0px ${H}px)`,
        opacity: 1,
        transform: "rotateY(-90deg)",
        transformOrigin: "left center",
      });
      gsap.set(leafBack, {
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        opacity: 1,
        transform: "rotateY(-95deg)",
        transformOrigin: "left center",
      });
      gsap.set([shadow, curl, spineGlow], { opacity: 0, scaleX: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(leaf, { 
            clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`, 
            opacity: 1,
            transform: "rotateY(0deg)",
          });
          gsap.set(leafBack, { 
            clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`, 
            opacity: 0,
            transform: "rotateY(180deg)",
          });
          gsap.set([shadow, curl, spineGlow], { opacity: 0, scaleX: 0 });
          setFlipping(false);
        },
      });

      // Phase 1: Back face folds away
      tl.to(leafBack, {
        duration: 0.6,
        ease: "power2.inOut",
        opacity: 0,
        transform: "rotateY(180deg)",
        onUpdate: function() {
          const progress = this.progress();
          
          // Reverse polygon animation
          const topX = W - (progress * W * 0.95);
          const botX = W - (progress * W * 0.85);
          const curlTop = Math.sin(progress * Math.PI) * 6;
          const curlBot = Math.sin(progress * Math.PI) * 10;
          
          leafBack.style.clipPath = `polygon(
            ${topX}px ${curlTop}px, 
            ${W}px 0px, 
            ${W}px ${H}px, 
            ${botX}px ${H - curlBot}px
          )`;
          
          // Spine lighting
          const glowIntensity = Math.sin(progress * Math.PI) * 0.8;
          gsap.set(spineGlow, {
            opacity: glowIntensity,
            scaleX: glowIntensity,
            filter: `blur(${3 - progress * 2}px) brightness(${1.2 + progress * 0.3})`,
          });
        },
      })

      // Phase 2: Page unfolds with realistic polygon deformation
      .to(leaf, {
        duration: 0.8,
        ease: "power2.inOut",
        transform: "rotateY(5deg)",
        onUpdate: function() {
          const progress = this.progress();
          
          // Livebook-style unfold calculation
          const unfoldProgress = Math.sin((1 - progress) * Math.PI * 0.8);
          const curlAmount = unfoldProgress * 0.3;
          
          const topX = unfoldProgress * W * 0.95;
          const botX = unfoldProgress * W * 0.85;
          const midX = unfoldProgress * W * 0.1;
          const curlTop = Math.sin((1 - progress) * Math.PI) * 8;
          const curlBot = Math.sin((1 - progress) * Math.PI) * 12;
          
          leaf.style.clipPath = `polygon(
            ${topX}px ${curlTop}px, 
            ${W}px 0px, 
            ${W}px ${H}px, 
            ${botX}px ${H - curlBot}px
          )`;
          
          // Shadow animation
          const shadowIntensity = Math.sin((1 - progress) * Math.PI) * 0.4;
          const shadowScale = 0.2 + (Math.sin((1 - progress) * Math.PI) * 0.8);
          gsap.set(shadow, {
            opacity: shadowIntensity,
            scaleX: shadowScale,
            transform: `translateX(${-(1 - progress) * 20}px) translateY(${2 + (1 - progress) * 3}px)`,
          });
        },
      }, "-=0.3")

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

  const cur  = projects[currentIdx];
  const nxt  = projects[next(currentIdx)];

  return (
    <>
      <section
        ref={sectionRef}
        id="work"
        className="w-full relative overflow-hidden"
        style={{
          background:   "var(--color-paper)",
          borderTop:    "1px solid var(--color-rule)",
          borderBottom: "1px solid var(--color-rule)",
          paddingTop:   "5rem",
          paddingBottom:"6rem",
        }}
      >

        <div className="max-w-6xl mx-auto px-4 lg:px-10">
          {/* Header */}
          <div className="proj-header mb-10 text-center">
            <p className="mb-3 tracking-widest uppercase"
              style={{ fontFamily:"var(--font-sans)", fontSize:"0.62rem", color:"var(--color-ash)", letterSpacing:"0.26em" }}>
              ✦ Selected Work ✦
            </p>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(2.8rem,6vw,4.8rem)", color:"var(--color-ink)", letterSpacing:"-0.025em", lineHeight:1 }}>
              Four quiet labors.
            </h2>
          </div>

          {/* ── THE BOOK with professional 3D page turn system ──────────────────────── */}
          <div
            ref={bookRef}
            className="relative w-full mx-auto"
            style={{
              maxWidth: "900px",
              aspectRatio: "16 / 9",
              boxShadow:
                "0 20px 60px rgba(0,0,0,0.15)," +
                "0 0 0 1px var(--color-rule)," +
                "inset 0 0 60px rgba(26,15,2,0.05)",
              borderRadius: "2px",
              overflow: "hidden",
              perspective: "1200px",
              transformStyle: "preserve-3d",
            }}
          >
            {/* ── STATIC left page: always current project illustration ── */}
            <div className="absolute" style={{ 
              left:0, top:0, width:"50%", height:"100%", zIndex:1,
              transformStyle: "preserve-3d",
            }}>
              <LeftPage project={cur} />
            </div>

            {/* ── STATIC right page: NEXT project details (revealed by flip) ── */}
            <div className="absolute" style={{ 
              left:"50%", top:0, width:"50%", height:"100%", zIndex:2,
              transformStyle: "preserve-3d",
            }}>
              <RightPage project={nxt} onOpen={setActiveProject} />
            </div>

            {/* ── DYNAMIC PAGE SHADOW: follows the page curl ─────────────────────── */}
            <div
              ref={shadowRef}
              className="absolute top-0 bottom-0 pointer-events-none"
              style={{
                left:"50%", width:"100px", zIndex:4,
                background: "linear-gradient(to right, rgba(0,0,0,0.4), transparent)",
                transformOrigin: "left center",
                opacity: 0,
              }}
            />

            {/* ── PAGE CURL EFFECT: realistic paper curling ─────────────────────── */}
            <div
              ref={curlRef}
              className="absolute top-0 bottom-0 pointer-events-none"
              style={{
                left:"50%", width:"60px", zIndex:3,
                background: "linear-gradient(to right, rgba(255,255,255,0.2), transparent)",
                transformOrigin: "left center",
                opacity: 0,
                filter: "blur(1px)",
              }}
            />

            {/* ── FRONT PAGE: current project details, 3D transforms ───────────────── */}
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
              <div style={{
                position: "absolute",
                inset: 0,
                transform: "rotateY(0deg)",
                backfaceVisibility: "hidden",
              }}>
                <RightPage project={cur} onOpen={setActiveProject} />
              </div>
              
              {/* Page edge highlight */}
              <div className="absolute inset-0 pointer-events-none" style={{
                background: "linear-gradient(to right, rgba(255,255,255,0.1) 0%, transparent 20%)",
                zIndex: 10,
              }} />
            </div>

            {/* ── BACK PAGE: next illustration, 3D transforms ─────────────────────── */}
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
              <div style={{
                position: "absolute",
                inset: 0,
                transform: "rotateY(180deg)",
                backfaceVisibility: "hidden",
              }}>
                <LeftPage project={nxt} />
              </div>
              
              {/* Back page edge highlight */}
              <div className="absolute inset-0 pointer-events-none" style={{
                background: "linear-gradient(to left, rgba(255,255,255,0.08) 0%, transparent 20%)",
                zIndex: 10,
              }} />
            </div>

            {/* ── Enhanced book spine with realistic lighting ─────────────────────── */}
            <div className="absolute top-0 bottom-0 pointer-events-none" style={{
              left:"calc(50% - 3px)", width:"6px", zIndex:8,
              background: "linear-gradient(180deg, rgba(26,15,2,0.4) 0%, rgba(26,15,2,0.2) 50%, rgba(26,15,2,0.4) 100%)",
              boxShadow: "0 0 12px rgba(26,15,2,0.4), inset 0 0 4px rgba(0,0,0,0.3)",
            }} />

            {/* ── Professional animated spine lighting ─────────────────────────── */}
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

            {/* ── Page stack visualization ─────────────────────────────────────── */}
            {[...Array(5)].map((_, i) => (
              <div key={i} className="absolute top-0 bottom-0 pointer-events-none" style={{
                right: `${i * 2}px`,
                width: "2px",
                zIndex: 0,
                background: i % 2 === 0 ? "rgba(220,200,160,0.9)" : "rgba(200,175,130,0.6)",
              }} />
            ))}
          </div>

          {/* ── Navigation ────────────────────────────────────────────── */}
          <div className="flex items-center justify-center gap-8 mt-9">
            <button
              onClick={() => turnPage("prev")}
              disabled={flipping}
              aria-label="Previous project"
              className="transition-transform duration-200"
              style={{
                fontFamily:"var(--font-display)", fontSize:"1.6rem", lineHeight:1,
                color: flipping ? "rgba(26,15,2,0.25)" : "var(--color-ink)",
                background:"none", border:"none",
                cursor: flipping ? "default" : "pointer",
              }}
              onMouseEnter={e => !flipping && ((e.currentTarget as HTMLElement).style.transform = "translateX(-4px)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.transform = "translateX(0)")}
            >←</button>

            <div className="flex items-center gap-3">
              {projects.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (i === currentIdx || flipping) return;
                    /* Multi-jump: just turn repeatedly until we reach i */
                    const dir = i > currentIdx ? "next" : "prev";
                    /* Simple single-turn to the target (jump) */
                    if (!flipping) {
                      setCurrentIdx(i);
                    }
                  }}
                  aria-label={`Go to project ${i + 1}: ${projects[i].name}`}
                  style={{
                    width: i === currentIdx ? "30px" : "8px",
                    height:"8px", borderRadius:"4px", border:"none", padding:0,
                    background: i === currentIdx ? "var(--color-ink)" : "rgba(26,15,2,0.2)",
                    cursor:"pointer",
                    transition:"all 0.45s cubic-bezier(0.16,1,0.3,1)",
                  }}
                />
              ))}
            </div>

            <button
              onClick={() => turnPage("next")}
              disabled={flipping}
              aria-label="Next project"
              className="transition-transform duration-200"
              style={{
                fontFamily:"var(--font-display)", fontSize:"1.6rem", lineHeight:1,
                color: flipping ? "rgba(26,15,2,0.25)" : "var(--color-ink)",
                background:"none", border:"none",
                cursor: flipping ? "default" : "pointer",
              }}
              onMouseEnter={e => !flipping && ((e.currentTarget as HTMLElement).style.transform = "translateX(4px)")}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.transform = "translateX(0)")}
            >→</button>
          </div>

          <p className="text-center mt-3" style={{ fontFamily:"var(--font-sans)", fontSize:"0.62rem", color:"rgba(212,184,96,0.3)", letterSpacing:"0.12em" }}>
            Drag or use ← → to turn pages
          </p>
        </div>
      </section>

      <CaseStudyModal project={activeProject} onClose={() => setActiveProject(null)} />
    </>
  );
}
