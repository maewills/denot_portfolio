"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { analytics } from "@/lib/analytics";

/* ── Leaf pile data (mirrors Footer.tsx constants) ──────────────────────────
   Rendered inside the section's own stacking context at zIndex 50 so the
   pile always paints above the slider layers (draggableArea:10, dragger:11,
   after:3, cat:2) without fighting cross-context z-index ordering. ───────── */
const DESKTOP_PILES = [
  { src: "/pile of leaves 3.png", left: "-4%",  w: "44%", flip: false, op: 0.90, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "14%",  w: "40%", flip: true,  op: 0.87, bottom: 4 },
  { src: "/pile of leaves 1.png", left: "30%",  w: "34%", flip: false, op: 0.83, bottom: 9 },
  { src: "/pile of leaves 3.png", left: "46%",  w: "36%", flip: true,  op: 0.80, bottom: 13 },
  { src: "/pile of leaves 3.png", left: "60%",  w: "34%", flip: false, op: 0.83, bottom: 9 },
  { src: "/pile of leaves 2.png", left: "74%",  w: "38%", flip: true,  op: 0.87, bottom: 4 },
  { src: "/pile of leaves 3.png", left: "90%",  w: "44%", flip: false, op: 0.90, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "106%", w: "20%", flip: true,  op: 0.88, bottom: 2 },
] as const;

const MOBILE_PILES = [
  { src: "/pile of leaves 3.png", left: "-8%",  w: "88%", flip: false, op: 0.90, bottom: 0 },
  { src: "/pile of leaves 3.png", left: "22%",  w: "80%", flip: true,  op: 0.86, bottom: 4 },
  { src: "/pile of leaves 1.png", left: "48%",  w: "72%", flip: false, op: 0.82, bottom: 8 },
  { src: "/pile of leaves 3.png", left: "70%",  w: "76%", flip: true,  op: 0.85, bottom: 3 },
  { src: "/pile of leaves 3.png", left: "92%",  w: "28%", flip: false, op: 0.88, bottom: 0 },
] as const;

const SCATTERED_LEAVES = [
  { src: "/leaf 1.png",  left: "5%",  bottom: 115, rot:  35, size: 40 },
  { src: "/leaf 7.png",  left: "22%", bottom: 95,  rot:  78, size: 36 },
  { src: "/leaf 4.png",  left: "40%", bottom: 78,  rot: -23, size: 40 },
  { src: "/leaf 9.png",  left: "57%", bottom: 65,  rot: 134, size: 34 },
  { src: "/leaf 6.png",  left: "74%", bottom: 90,  rot:  45, size: 38 },
  { src: "/leaf 11.png", left: "90%", bottom: 112, rot: -67, size: 36 },
] as const;

export function BeforeAfterSlider() {
  const [isMobile, setIsMobile] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const beforeAfterWrapRef = useRef<HTMLDivElement>(null);
  const afterImgWrapRef = useRef<HTMLDivElement>(null);
  const draggerRef = useRef<HTMLDivElement>(null);
  const draggableAreaRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const beforeAfterWrap = beforeAfterWrapRef.current;
    const afterImgWrap = afterImgWrapRef.current;
    const dragger = draggerRef.current;
    const draggableArea = draggableAreaRef.current;
    
    if (!beforeAfterWrap || !afterImgWrap || !dragger || !draggableArea) return;

    let startX = 0;
    let startY = 0;
    // null = not yet decided, 'h' = horizontal drag, 'v' = vertical scroll
    let gesture: 'h' | 'v' | null = null;

    // Set initial position to show 70% orange coverage
    const rect = beforeAfterWrap.getBoundingClientRect();
    const initialX = (rect.width * 0.70) - 150;
    gsap.set(dragger, { x: initialX });
    afterImgWrap.style.clipPath = `inset(0px ${rect.width * 0.30}px 0px 0px)`;

    // Initial animation
    gsap.fromTo(dragger,
      { x: 0 },
      { x: initialX, duration: 1.5, ease: "power3.out", delay: 0.5 }
    );

    const applyPosition = (clientX: number) => {
      const r = beforeAfterWrap.getBoundingClientRect();
      const clampedX = Math.max(0, Math.min(r.width, clientX - r.left));
      gsap.set(dragger, { x: clampedX - 150 });
      afterImgWrap.style.clipPath = `inset(0px ${r.width - clampedX}px 0px 0px)`;
    };

    // ── Mouse (desktop) ───────────────────────────────────────────────────
    const handleMouseDown = (e: MouseEvent) => {
      isDraggingRef.current = true;
      setIsDragging(true);
      startX = e.clientX;
      e.preventDefault();
      analytics.sliderInteraction('drag_start', { startX, isMobile: false });
    };
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      applyPosition(e.clientX);
    };
    const handleMouseUp = () => {
      isDraggingRef.current = false;
      setIsDragging(false);
    };

    // ── Touch (mobile) ────────────────────────────────────────────────────
    // Strategy: allow pan-y (vertical scroll) by default.
    // On touchstart we record the start position but do NOT preventDefault,
    // letting the browser keep its scroll intent.
    // On first touchmove we decide direction:
    //   Δx > Δy  → horizontal drag  → we preventDefault and drive the slider.
    //   Δy ≥ Δx  → vertical scroll  → we bail out and let the browser scroll.
    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      gesture = null; // reset for each new touch
      // Do NOT preventDefault here — that would kill vertical scroll
      analytics.sliderInteraction('drag_start', { startX, isMobile: true });
    };
    const handleTouchMove = (e: TouchEvent) => {
      const dx = Math.abs(e.touches[0].clientX - startX);
      const dy = Math.abs(e.touches[0].clientY - startY);

      if (gesture === null) {
        if (dx < 6 && dy < 6) return; // too small to decide yet
        gesture = dx > dy ? 'h' : 'v';
        if (gesture === 'h') {
          isDraggingRef.current = true;
          setIsDragging(true);
        }
      }
      if (gesture === 'v') return; // let the browser scroll

      // Confirmed horizontal drag
      e.preventDefault(); // block scroll for this gesture
      applyPosition(e.touches[0].clientX);
    };
    const handleTouchEnd = () => {
      isDraggingRef.current = false;
      setIsDragging(false);
      gesture = null;
    };

    // Mouse events
    draggableArea.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // Touch events — touchstart passive:true (no preventDefault there),
    // touchmove passive:false so we CAN preventDefault for horizontal drags
    draggableArea.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd);

    return () => {
      draggableArea.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      draggableArea.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  return (
    <section
      id="experience-design"
      className="relative"
      style={{
        backgroundColor: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        borderBottom: "1px solid var(--color-rule)",
        paddingBottom: isMobile ? "0px" : "40px",
        minHeight: isMobile ? "70vh" : "100vh",
        position: "relative",
        zIndex: 1,  /* Creates a self-contained stacking context so all child
                       z-indices (draggableArea:10, dragger:11) stay local to
                       this section. Global z-index 1 keeps the section below
                       the footer (z-index 20) and falling leaves (z-index 12),
                       so the leaf pile and footer are never hidden by the slider. */
      }}
    >
      {/* Slider Content - full width without container padding */}
      <div style={{ position: 'relative', width: '100%',
                  overflow: 'visible', height: isMobile ? '65vh' : '70vh',
                  isolation: 'isolate' }}>
          <div className="before-after-outer" style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: isMobile ? '70vh' : '100vh'
          }}>
        <div 
          ref={beforeAfterWrapRef}
          className="before-after-wrap"
          style={{
            width: '100%',
                  overflow: 'visible',
            height: '100%',
            position: 'relative'
          }}
        >
          {/* Full-width draggable area — sits above everything so the whole
              slider (including the orange side) is interactive */}
          <div
            ref={draggableAreaRef}
            className="draggable-area"
            style={{
              position: 'absolute',
              top: '0%',
              /* On desktop, stop the drag zone 200px from the bottom so the leaf pile
                 can sit on top of the slider without fighting the grab cursor. */
              bottom: isMobile ? '0%' : '200px',
              left: '0%',
              right: '0%',
              zIndex: 10,
              cursor: isDragging ? 'grabbing' : 'grab',
              userSelect: 'none',
              touchAction: 'pan-y' // allow vertical scroll; JS handles horizontal drag
            }}
          />

          {/* Dragger - visual pointer only */}
          <div
            ref={draggerRef}
            className="dragger"
            style={{
              zIndex: 11,
              width: '300px',
              height: '300px',
              backgroundColor: 'transparent',
              borderRadius: '15px',
              justifyContent: 'center',
              alignItems: 'center',
              display: 'flex',
              position: 'absolute',
              top: '10%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none', // Disable pointer events on visual dragger
            }}
          >
            <img 
              src="/pointer flipped.png" 
              alt="Slider handle"
              style={{
                width: '120px',
                height: '120px',
                objectFit: 'contain',
                pointerEvents: 'none'
              }}
            />
          </div>

          {/* Before Side - Purple Typography */}
          <div 
            className="img-wrap is-before"
            style={{
              position: 'absolute',
              top: '0%',
              bottom: '0%',
              left: '0%',
              right: '0%',
              backgroundColor: 'rgba(21,12,42,0.88)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              overflow: 'visible'
            }}
          >
            <div className="text-left" style={{ width: isMobile ? 'calc(100% - 80px)' : 'calc(100% - 80px)', marginLeft: isMobile ? '40px' : '40px', paddingTop: '20px', textAlign: 'left', minWidth: isMobile ? '200px' : 'auto' }}>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: isMobile ? 'clamp(4.5rem, 12vw, 9rem)' : 'clamp(6rem, 16vw, 12rem)',
                  color: 'var(--color-paper)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 80px rgba(255,255,255,0.1)',
                  lineHeight: '0.65',
                  marginBottom: '0.5rem',
                  transform: 'perspective(500px) rotateY(-2deg)',
                  fontWeight: '900',
                  textAlign: 'left',
                  overflow: 'visible',
                }}
              >
                BUILDING
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: isMobile ? 'clamp(5rem, 13vw, 10rem)' : 'clamp(7rem, 18vw, 14rem)',
                  color: 'var(--color-paper)',
                  letterSpacing: '-0.05em',
                  textTransform: 'uppercase',
                  textShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 120px rgba(255,255,255,0.15)',
                  lineHeight: '0.55',
                  marginBottom: '0.25rem',
                  transform: 'perspective(500px) rotateY(2deg)',
                  fontWeight: '900',
                  textAlign: 'left',
                  overflow: 'visible',
                }}
              >
                WORLDS
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(4rem, 12vw, 8rem)',
                  color: 'var(--color-paper)',
                  letterSpacing: '-0.03em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3)',
                  lineHeight: '0.7',
                  transform: 'perspective(500px) rotateY(-1deg)',
                  fontWeight: '800',
                  marginTop: '1rem',
                  textAlign: 'left',
                  overflow: 'visible'
                }}
              >
                TO LOSE
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(5rem, 14vw, 10rem)',
                  color: 'var(--color-paper)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                  lineHeight: '0.65',
                  transform: 'perspective(500px) rotateY(1deg)',
                  fontWeight: '800',
                  textAlign: 'left',
                  overflow: 'visible'
                }}
              >
                YOUR
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(5rem, 14vw, 10rem)',
                  color: 'var(--color-paper)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                  lineHeight: '0.65',
                  transform: 'perspective(500px) rotateY(1deg)',
                  fontWeight: '800',
                  textAlign: 'left',
                  overflow: 'visible'
                }}
              >
                SELF
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(5rem, 14vw, 10rem)',
                  color: 'var(--color-paper)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                  lineHeight: '0.65',
                  transform: 'perspective(500px) rotateY(1deg)',
                  fontWeight: '800',
                  textAlign: 'left',
                  overflow: 'visible'
                }}
              >
                IN
              </h1>
            </div>
          </div>

          {/* Cat image - positioned between purple and orange layers */}
          <div style={{
            position: 'absolute',
            right: isMobile ? '-80px' : '-300px',
            bottom: isMobile ? '-40px' : '-300px',
            width: isMobile ? '380px' : '1440px',
            height: isMobile ? '380px' : '1440px',
            zIndex: 2
          }}>
            <img 
              src="/cat 2.png" 
              alt="Cat illustration"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                filter: 'drop-shadow(0 12px 24px rgba(26,15,2,0.4)) drop-shadow(0 0 20px rgba(212, 184, 96, 0.3))'
              }}
            />
          </div>

          {/* After Side - Paper Slide */}
          <div 
            ref={afterImgWrapRef}
            className="img-wrap is-after"
            style={{
              position: 'absolute',
              overflow: 'hidden',
              top: '0%',
              bottom: '0%',
              left: '0%',
              right: '0%',
              zIndex: 3,
              clipPath: 'inset(0 25% 0 0)',
              flexFlow: 'column',
              justifyContent: 'center',
              alignItems: 'flex-start',
              display: 'flex',
              background: 'rgba(255, 146, 69, 0.7)',
              backgroundImage: 'linear-gradient(135deg, rgba(255, 146, 69, 0.7) 0%, rgba(255, 146, 69, 0.7) 40%, rgba(255, 146, 69, 0.7) 100%)',
              border: '1px solid rgba(139, 69, 19, 0.2)',
              boxShadow: 'inset 0 0 30px rgba(26, 15, 2, 0.07), 0 4px 8px rgba(0, 0, 0, 0.2)'
            }}
          >
            {/* Paper texture overlay */}
            <div style={{
              position: 'absolute',
              inset: 0,
              background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26, 15, 2, 0.04) 30px)',
              pointerEvents: 'none'
            }} />
            
            {/* Book corner ornaments */}
            <div style={{
              position: 'absolute',
              top: '10px',
              left: '10px',
              width: '14px',
              height: '14px',
              pointerEvents: 'none',
              borderColor: 'rgba(26, 15, 2, 0.18)',
              borderStyle: 'solid',
              borderWidth: '0',
              borderTopWidth: '1.5px',
              borderLeftWidth: '1.5px'
            }} />
            <div style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              width: '14px',
              height: '14px',
              pointerEvents: 'none',
              borderColor: 'rgba(26, 15, 2, 0.18)',
              borderStyle: 'solid',
              borderWidth: '0',
              borderTopWidth: '1.5px',
              borderRightWidth: '1.5px'
            }} />

            <div className="text-left z-10 relative" style={{
              position: 'absolute',
              top: '50%',
              left: isMobile ? '1rem' : '2rem',
              transform: 'translateY(-50%)',
              maxWidth: isMobile ? '62%' : '40%',
              overflowY: 'hidden',
            }}>
              <div className="space-y-8" style={{ maxWidth: '100%' }}>
                {/* Page number */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: '8px',
                  marginBottom: '30px',
                  fontSize: '0.6rem',
                  color: 'rgba(21,12,42,0.88)',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase'
                }}>
                  <span style={{ fontSize: '0.7rem' }}>◆</span>
                  <span>EXPERIENCE DESIGN</span>
                  <span style={{ fontSize: '0.7rem' }}>◆</span>
                </div>
                
                {isMobile ? (
                  /* Mobile: inline layout */
                  <>
                    <div className="text-caption tracking-widest uppercase" style={{
                      color: 'black',
                      textShadow: '0 0 30px rgba(0, 0, 0, 0.8), 0 0 60px rgba(0, 0, 0, 0.4)'  /* Dark shadow glow */
                    }}>
                      DENOT
                    </div>
                    <h1 className="text-display text-4xl sm:text-6xl lg:text-8xl font-black" style={{
                      color: '#2c1810',
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      lineHeight: 1.1,
                      textShadow: '3px 3px 6px rgba(0,0,0,0.7), 0 0 40px rgba(0, 0, 0, 0.8), 0 0 80px rgba(0, 0, 0, 0.4)',  /* Dark shadow glow */
                      fontSize: isMobile ? '2rem' : undefined
                    }}>
                      Builds
                    </h1>
                  </>
                ) : (
                  /* Desktop: block layout with DENOT above BUILDS */
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div className="text-caption tracking-widest uppercase" style={{
                      color: 'black',
                      marginBottom: '0.5rem'  /* Space above BUILDS */
                    }}>
                      DENOT
                    </div>
                    <h1 className="text-display text-4xl sm:text-6xl lg:text-8xl font-black" style={{
                      color: '#2c1810',
                      letterSpacing: "0.05em",
                      textTransform: "uppercase",
                      lineHeight: 1.1,
                      textShadow: '3px 3px 6px rgba(0,0,0,0.7), 0 0 40px rgba(0, 0, 0, 0.8), 0 0 80px rgba(0, 0, 0, 0.4)',  /* Dark shadow glow */
                      fontSize: isMobile ? '2rem' : undefined
                    }}>
                      Builds
                    </h1>
                  </div>
                )}
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                Digital spaces you can enter, explore, and remember.
              </p>
                
            <div className="my-8" style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
              {/* Line above */}
              <div style={{
                height: '1px',
                background: 'linear-gradient(90deg, transparent, black, transparent)',
                marginBottom: '2rem'
              }} />
              
              <div className="space-y-4" style={{ marginTop: '1rem' }}>
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                  If you're building something with a point of view.
                </p>
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                  If you want it to feel hand crafted.
                </p>
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                  If you want the story and the system to agree.
                </p>
              </div>
              
              {/* Line below */}
              <div style={{
                height: '1px',
                background: 'linear-gradient(90deg, transparent, black, transparent)',
                marginTop: '2rem'
              }} />
            </div>
                
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)',  /* Dark shadow glow */
                  marginBottom: isMobile ? '0' : '80px'
                }}>
                  Denot is where that kind of work gets built.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* ── Leaf pile ────────────────────────────────────────────────────────────
           Lives inside the section at z:50 so it always paints above the slider
           layers (isolation div z:auto → step 6; draggableArea/dragger z:10/11
           inside it; pile z:50 → step 7, definitely on top).

           translateY pushes the container partially below the section boundary
           so the pile straddles it: the top half overlays the slider images and
           the bottom half overflows into the footer area (section has no
           overflow:hidden, and section z:1 > footer z:auto in root context so
           the overflow is always visible above the footer).

           On desktop the draggable area stops 200px from the section bottom, so
           the pile sits in pointer-events-free space and the grab cursor never
           appears over the leaves.
           ───────────────────────────────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        style={{
          position:      "absolute",
          bottom:        0,
          left:          0,
          right:         0,
          height:        isMobile ? 100 : 160,
          pointerEvents: "none",
          zIndex:        50,
          overflow:      "visible",
          transform:     isMobile ? "translateY(40px)" : "translateY(60px)",
        }}
      >
        {/* Hand-drawn ground line */}
        <svg
          viewBox="0 0 1000 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ position: "absolute", bottom: 10, left: 0, width: "100%", height: 24, pointerEvents: "none", zIndex: 0 }}
        >
          <path d="M-5,14 C35,10 75,17 115,13 C155,10 195,16 235,12 C275,9 315,16 355,13 C395,10 435,16 475,12 C515,9 555,16 595,13 C635,10 675,15 715,12 C755,9 795,16 835,13 C875,10 915,15 955,12 C975,11 990,14 1005,13" stroke="rgba(205,133,63,0.6)" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-5,13 C35,9 75,16 115,12 C155,9 195,15 235,11 C275,8 315,15 355,12 C395,9 435,15 475,11 C515,8 555,15 595,12 C635,9 675,14 715,11 C755,8 795,15 835,12 C875,9 915,14 955,11 C975,10 990,13 1005,12" stroke="rgba(222,184,135,0.7)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        {/* Pile images */}
        {(isMobile ? MOBILE_PILES : DESKTOP_PILES).map((pile, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`pile-${i}`}
            src={pile.src}
            alt=""
            style={{
              position:  "absolute",
              bottom:    pile.bottom,
              left:      pile.left,
              width:     pile.w,
              height:    "auto",
              opacity:   pile.op * 0.65,
              transform: pile.flip ? "scaleX(-1)" : undefined,
              filter:    "blur(0.3px) contrast(1.05) saturate(1.1)",
              zIndex:    2 + (i % 2),
            }}
          />
        ))}

        {/* Scattered individual leaves — desktop only */}
        {!isMobile && SCATTERED_LEAVES.map((leaf, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`leaf-${i}`}
            src={leaf.src}
            alt=""
            style={{
              position:  "absolute",
              left:      leaf.left,
              bottom:    leaf.bottom,
              width:     leaf.size,
              height:    leaf.size,
              objectFit: "contain",
              transform: `rotate(${leaf.rot}deg)`,
              filter:    "blur(0.3px) contrast(1.05) saturate(1.1)",
              opacity:   0.88 * 0.65,
              zIndex:    3,
            }}
          />
        ))}
      </div>
    </section>
  );
}
