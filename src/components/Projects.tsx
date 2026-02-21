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

  /* Refs for the clip-path elements */
  const sectionRef   = useRef<HTMLElement>(null);
  const bookRef      = useRef<HTMLDivElement>(null);
  const leafRef      = useRef<HTMLDivElement>(null);       // front of turning page (right half)
  const backFaceRef  = useRef<HTMLDivElement>(null);       // back of turning page (appears on left half)
  const spineGlowRef = useRef<HTMLDivElement>(null);       // animated crease shadow

  /* Store current book dimensions for clip-path math */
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

  /* ── Core page-turn using clip-path polygon ───────────────────────────── */
  const turnPage = useCallback((dir: "next" | "prev") => {
    if (flipping) return;
    setFlipping(true);

    const { W, H } = dimRef.current;
    if (!W || !H || !leafRef.current || !backFaceRef.current || !spineGlowRef.current) {
      setFlipping(false);
      return;
    }

    const leaf      = leafRef.current;
    const backFace  = backFaceRef.current;
    const spineGlow = spineGlowRef.current;

    /* ── Going NEXT: right page folds toward spine, back face opens left ── */
    if (dir === "next") {
      /* Leaf starts full (right half) */
      gsap.set(leaf, {
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        opacity: 1,
      });
      /* Back face starts as nothing (line at spine) */
      gsap.set(backFace, {
        clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`,
        opacity: 1,
      });
      gsap.set(spineGlow, { opacity: 0, scaleX: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          setCurrentIdx(prev(currentIdx) === currentIdx ? next(currentIdx) : next(currentIdx));
          /* Reset leaf to full, backFace to nothing — content swapped by state */
          gsap.set(leaf,     { clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`, opacity:1 });
          gsap.set(backFace, { clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`, opacity:0 });
          gsap.set(spineGlow,{ opacity:0, scaleX:0 });
          setFlipping(false);
        },
      });

      /* Phase 1: leaf folds — polygon collapses from left edge toward spine */
      tl.to(leaf, {
        duration: 0.7,
        ease: "power2.in",
        onUpdate() {
          const p  = this.progress();           // 0→1
          /* trapezoid: top-left corner sweeps rightward; bottom-left stays */
          /* simulating a page peeling from the top-left corner             */
          const topX    = p * W;               // top-left x creeps right
          const botX    = p * W * 0.88;        // bottom slightly lags (curl)
          const midBow  = p * W * 0.06;        // tiny midpoint bow for realism
          leaf.style.clipPath = `polygon(${topX}px 0px, ${W}px 0px, ${W}px ${H}px, ${botX}px ${H}px)`;
          /* Spine crease brightens then dims */
          spineGlow.style.opacity = String(Math.sin(p * Math.PI) * 0.55);
          spineGlow.style.transform = `scaleX(${Math.sin(p * Math.PI)})`;
        },
      })
      /* Phase 2: back face expands — polygon grows from spine toward left */
      .to(backFace, {
        duration: 0.7,
        ease: "power2.out",
        onUpdate() {
          const p = this.progress(); // 0→1
          const topX   = W - p * W;            // top-right sweeps leftward
          const botX   = W - p * W * 0.88;     // bottom lags slightly
          backFace.style.clipPath = `polygon(${topX}px 0px, ${W}px 0px, ${W}px ${H}px, ${botX}px ${H}px)`;
          spineGlow.style.opacity = String(Math.sin((1 - p) * Math.PI) * 0.55);
        },
      }, "-=0.12"); // slight overlap for continuity
    }

    /* ── Going PREV: reverse — back face folds from left, leaf opens right ── */
    else {
      const prevIdx = prev(currentIdx);
      setCurrentIdx(prevIdx); // swap content immediately

      /* Leaf starts as nothing, back face starts full (left half) */
      gsap.set(leaf, {
        clipPath: `polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`,
        opacity: 1,
      });
      gsap.set(backFace, {
        clipPath: `polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`,
        opacity: 1,
      });
      gsap.set(spineGlow, { opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(leaf,     { clipPath:`polygon(0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px)`, opacity:1 });
          gsap.set(backFace, { clipPath:`polygon(${W}px 0px, ${W}px 0px, ${W}px ${H}px, ${W}px ${H}px)`, opacity:0 });
          gsap.set(spineGlow,{ opacity:0 });
          setFlipping(false);
        },
      });

      /* Phase 1: back face folds away */
      tl.to(backFace, {
        duration: 0.7,
        ease: "power2.in",
        onUpdate() {
          const p = this.progress();
          const topX = p * W;
          const botX = p * W * 0.88;
          backFace.style.clipPath = `polygon(${topX}px 0px, ${W}px 0px, ${W}px ${H}px, ${botX}px ${H}px)`;
          spineGlow.style.opacity = String(Math.sin(p * Math.PI) * 0.55);
        },
      })
      /* Phase 2: leaf opens */
      .to(leaf, {
        duration: 0.7,
        ease: "power2.out",
        onUpdate() {
          const p = this.progress();
          const topX = W - p * W;
          const botX = W - p * W * 0.88;
          leaf.style.clipPath = `polygon(${topX}px 0px, ${W}px 0px, ${W}px ${H}px, ${botX}px ${H}px)`;
          spineGlow.style.opacity = String(Math.sin((1 - p) * Math.PI) * 0.55);
        },
      }, "-=0.12");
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
          background: "linear-gradient(180deg, var(--color-midnight) 0%, #1a0932 50%, var(--color-midnight) 100%)",
          borderTop:    "4px solid rgba(212,184,96,0.28)",
          borderBottom: "4px solid rgba(212,184,96,0.28)",
          paddingTop:   "5rem",
          paddingBottom:"6rem",
        }}
      >
        {/* Atmospheric glows */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true" style={{
          background:
            "radial-gradient(ellipse at 18% 28%, rgba(212,184,96,0.07) 0%, transparent 42%)," +
            "radial-gradient(ellipse at 82% 72%, rgba(122,74,175,0.09) 0%, transparent 38%)",
        }} />

        <div className="max-w-6xl mx-auto px-4 lg:px-10">
          {/* Header */}
          <div className="proj-header mb-10 text-center">
            <p className="mb-3 tracking-widest uppercase"
              style={{ fontFamily:"var(--font-sans)", fontSize:"0.62rem", color:"rgba(212,184,96,0.75)", letterSpacing:"0.26em" }}>
              ✦ Selected Work ✦
            </p>
            <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(2.8rem,6vw,4.8rem)", color:"var(--color-paper)", letterSpacing:"-0.025em", lineHeight:1 }}>
              Four quiet labors.
            </h2>
          </div>

          {/* ── THE BOOK ──────────────────────────────────────────────── */}
          <div
            ref={bookRef}
            className="relative w-full mx-auto"
            style={{
              maxWidth: "900px",
              aspectRatio: "16 / 9",
              boxShadow:
                "0 40px 100px rgba(0,0,0,0.6)," +
                "0 0 0 1px rgba(212,184,96,0.18)," +
                "inset 0 0 60px rgba(26,15,2,0.05)",
              borderRadius: "2px",
              overflow: "hidden",
            }}
          >
            {/* ── STATIC left page: always current project illustration ── */}
            <div className="absolute" style={{ left:0, top:0, width:"50%", height:"100%", zIndex:1 }}>
              <LeftPage project={cur} />
            </div>

            {/* ── STATIC right page: NEXT project details (revealed by flip) ── */}
            <div className="absolute" style={{ left:"50%", top:0, width:"50%", height:"100%", zIndex:2 }}>
              <RightPage project={nxt} onOpen={setActiveProject} />
            </div>

            {/* ── LEAF front: current project details, clips away during flip ── */}
            <div
              ref={leafRef}
              className="absolute"
              style={{ left:"50%", top:0, width:"50%", height:"100%", zIndex:5, willChange:"clip-path" }}
            >
              <RightPage project={cur} onOpen={setActiveProject} />

              {/* Shadow gradient — darkens the leading edge of the fold */}
              <div className="absolute inset-0 pointer-events-none" style={{
                background: "linear-gradient(to right, rgba(26,15,2,0.25) 0%, transparent 18%)",
                zIndex: 10,
              }} />
            </div>

            {/* ── BACK FACE: next illustration, appears on left half during flip ── */}
            <div
              ref={backFaceRef}
              className="absolute"
              style={{
                left:0, top:0, width:"50%", height:"100%",
                zIndex:6, willChange:"clip-path", opacity:0,
                /* Mirrors the left page visually */
                clipPath: "polygon(300px 0px, 300px 0px, 300px 600px, 300px 600px)",
              }}
            >
              <LeftPage project={nxt} />

              {/* Shadow on the trailing edge */}
              <div className="absolute inset-0 pointer-events-none" style={{
                background: "linear-gradient(to left, rgba(26,15,2,0.22) 0%, transparent 18%)",
                zIndex: 10,
              }} />
            </div>

            {/* ── Book spine / crease glow ───────────────────────────── */}
            <div className="absolute top-0 bottom-0 pointer-events-none" style={{
              left:"calc(50% - 2px)", width:"4px", zIndex:8,
              background: "linear-gradient(180deg, rgba(26,15,2,0.35) 0%, rgba(26,15,2,0.18) 50%, rgba(26,15,2,0.35) 100%)",
              boxShadow: "0 0 8px rgba(26,15,2,0.3)",
            }} />

            {/* ── Animated crease light flash ──────────────────────── */}
            <div
              ref={spineGlowRef}
              className="absolute top-0 bottom-0 pointer-events-none"
              style={{
                left:"calc(50% - 12px)", width:"24px", zIndex:9,
                background: "linear-gradient(90deg, transparent, rgba(255,245,220,0.45), transparent)",
                opacity:0, transformOrigin:"center",
                transform: "scaleX(0)",
              }}
            />

            {/* ── Page stack (right side) — shows book thickness ──── */}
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
                color: flipping ? "rgba(212,184,96,0.25)" : "rgba(212,184,96,0.8)",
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
                    background: i === currentIdx ? "rgba(212,184,96,0.9)" : "rgba(212,184,96,0.22)",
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
                color: flipping ? "rgba(212,184,96,0.25)" : "rgba(212,184,96,0.8)",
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
