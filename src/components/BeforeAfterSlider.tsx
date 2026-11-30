"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { EVENTS, track } from "@/lib/analytics";
import { makeT, type Words } from "@/lib/copy/words";

export function BeforeAfterSlider({ words }: { words: Words }) {
  const t = makeT(words);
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
      track(EVENTS.sliderDragged, { input: 'mouse' });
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
      track(EVENTS.sliderDragged, { input: 'touch' });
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
              alt={t("xd.handle.alt")}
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
                {t("xd.before.1")}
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
                {t("xd.before.2")}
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
                {t("xd.before.3")}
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
                {t("xd.before.4")}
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
                {t("xd.before.5")}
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
                {t("xd.before.6")}
              </h1>
            </div>
          </div>

          {/* Cat image - positioned between purple and orange layers */}
          <div style={{
            position: 'absolute',
            right: isMobile ? '-40px' : '-200px',
            bottom: isMobile ? '-40px' : '-300px',
            width: isMobile ? '380px' : '1152px',
            height: isMobile ? '380px' : '1152px',
            zIndex: 2
          }}>
            <img 
              src="/cat4.png" 
              alt={t("xd.cat.alt")}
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
                  fontFamily: 'var(--font-sans)',
                  fontWeight: 600,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase'
                }}>
                  <span style={{ fontSize: '0.7rem' }}>◆</span>
                  <span>{t("xd.label")}</span>
                  <span style={{ fontSize: '0.7rem' }}>◆</span>
                </div>
                
                {isMobile ? (
                  /* Mobile: inline layout */
                  <>
                    <div className="text-caption tracking-widest uppercase" style={{
                      color: 'black',
                      textShadow: '0 0 30px rgba(0, 0, 0, 0.8), 0 0 60px rgba(0, 0, 0, 0.4)'  /* Dark shadow glow */
                    }}>
                      {t("xd.kicker")}
                    </div>
                    <h1 className="text-display text-4xl sm:text-6xl lg:text-8xl font-black" style={{
                      color: '#2c1810',
                      letterSpacing: "-0.03em",
                      textTransform: "uppercase",
                      lineHeight: 1,
                      textShadow: '3px 3px 6px rgba(0,0,0,0.7), 0 0 40px rgba(0, 0, 0, 0.8), 0 0 80px rgba(0, 0, 0, 0.4)',  /* Dark shadow glow */
                      fontSize: isMobile ? '2rem' : undefined
                    }}>
                      {t("xd.title")}
                    </h1>
                  </>
                ) : (
                  /* Desktop: block layout with DENOT above BUILDS */
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div className="text-caption tracking-widest uppercase" style={{
                      color: 'black',
                      marginBottom: '0.5rem'  /* Space above BUILDS */
                    }}>
                      {t("xd.kicker")}
                    </div>
                    <h1 className="text-display text-4xl sm:text-6xl lg:text-8xl font-black" style={{
                      color: '#2c1810',
                      letterSpacing: "-0.03em",
                      textTransform: "uppercase",
                      lineHeight: 1,
                      textShadow: '3px 3px 6px rgba(0,0,0,0.7), 0 0 40px rgba(0, 0, 0, 0.8), 0 0 80px rgba(0, 0, 0, 0.4)',  /* Dark shadow glow */
                      fontSize: isMobile ? '2rem' : undefined
                    }}>
                      {t("xd.title")}
                    </h1>
                  </div>
                )}
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                {t("xd.lead")}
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
                  {t("xd.if.1")}
                </p>
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                  {t("xd.if.2")}
                </p>
                <p className="text-display text-lg sm:text-2xl lg:text-3xl leading-relaxed" style={{ 
                  color: 'black',
                  fontSize: isMobile ? '1rem' : undefined,
                  textShadow: '0 0 25px rgba(0, 0, 0, 0.7), 0 0 50px rgba(0, 0, 0, 0.3)'  /* Dark shadow glow */
                }}>
                  {t("xd.if.3")}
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
                  {t("xd.closing")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Pile renders in Footer.tsx (z:200 in root context) so it overlays
          this section (z:1) on both mobile and desktop. */}
    </section>
  );
}
