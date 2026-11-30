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

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Where the page's edge sits, as a share of the width (0 = all world,
    // 1 = all page), so it holds through a resize or a turned phone.
    const edge = { at: 0.7 };
    // Where it is heading, which is where the next key press counts from
    let target = edge.at;
    const clamp = (at: number) => Math.max(0, Math.min(1, at));
    const draw = () => {
      const width = beforeAfterWrap.getBoundingClientRect().width;
      const x = width * edge.at;
      gsap.set(dragger, { x: x - 150 });
      afterImgWrap.style.clipPath = `inset(0px ${width - x}px 0px 0px)`;
      draggableArea.setAttribute("aria-valuenow", String(Math.round(edge.at * 100)));
    };
    /** Move the edge: at once while a finger or pointer is on it, or gliding there. */
    const moveTo = (at: number, glide = false) => {
      gsap.killTweensOf(edge);
      gsap.killTweensOf(dragger);
      target = clamp(at);
      if (glide && !reduce) gsap.to(edge, { at: target, duration: 0.45, ease: "power3.out", onUpdate: draw });
      else {
        edge.at = target;
        draw();
      }
    };
    const share = (clientX: number) => {
      const r = beforeAfterWrap.getBoundingClientRect();
      return (clientX - r.left) / r.width;
    };

    // Opening: the page rests at 70% and the hand travels in to its edge
    draw();
    if (!reduce) {
      const rest = beforeAfterWrap.getBoundingClientRect().width * 0.7 - 150;
      gsap.fromTo(dragger, { x: 0 }, { x: rest, duration: 1.5, ease: "power3.out", delay: 0.5 });
    }

    // ── One set of pointer events for mouse, touch and pen ───────────────
    // Mouse: the edge comes to the pointer and follows it.
    // Touch and pen: the edge moves with the finger from wherever it is put
    //   down, a little faster than the finger so a thumb can reach both ends,
    //   and a tap sends it to that spot. `touch-action: pan-y` leaves vertical
    //   scrolling to the browser, which cancels the pointer when it takes over.
    const TOUCH_GAIN = 1.25;
    let pointer: number | null = null;
    let startX = 0;
    let startAt = 0;
    let moved = false;

    const begin = (input: string) => {
      isDraggingRef.current = true;
      setIsDragging(true);
      track(EVENTS.sliderDragged, { input });
    };
    const end = () => {
      pointer = null;
      isDraggingRef.current = false;
      setIsDragging(false);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      pointer = e.pointerId;
      startX = e.clientX;
      startAt = edge.at;
      moved = false;
      if (e.pointerType === "mouse") {
        e.preventDefault();
        draggableArea.setPointerCapture(e.pointerId);
        begin("mouse");
        moved = true;
        moveTo(share(e.clientX), true);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (e.pointerType === "mouse") {
        moveTo(share(e.clientX));
        return;
      }
      const travelled = e.clientX - startX;
      if (!moved) {
        if (Math.abs(travelled) < 6) return;
        moved = true;
        draggableArea.setPointerCapture(e.pointerId);
        begin(e.pointerType);
      }
      moveTo(startAt + (travelled / beforeAfterWrap.getBoundingClientRect().width) * TOUCH_GAIN);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      if (!moved) {
        // a tap: send the edge there
        track(EVENTS.sliderDragged, { input: e.pointerType });
        moveTo(share(e.clientX), true);
      }
      end();
    };
    const onPointerCancel = (e: PointerEvent) => {
      if (e.pointerId === pointer) end();
    };

    // A trackpad's sideways swipe, or a tilted wheel
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      moveTo(edge.at - e.deltaX / beforeAfterWrap.getBoundingClientRect().width);
    };

    // The keyboard: the area is a slider
    const onKeyDown = (e: KeyboardEvent) => {
      const step = { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, PageDown: -0.2, PageUp: 0.2 }[e.key];
      if (step !== undefined) moveTo(target + step, true);
      else if (e.key === "Home") moveTo(0, true);
      else if (e.key === "End") moveTo(1, true);
      else return;
      e.preventDefault();
    };

    draggableArea.addEventListener("pointerdown", onPointerDown);
    draggableArea.addEventListener("pointermove", onPointerMove);
    draggableArea.addEventListener("pointerup", onPointerUp);
    draggableArea.addEventListener("pointercancel", onPointerCancel);
    draggableArea.addEventListener("wheel", onWheel, { passive: false });
    draggableArea.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", draw);

    return () => {
      gsap.killTweensOf(edge);
      gsap.killTweensOf(dragger);
      draggableArea.removeEventListener("pointerdown", onPointerDown);
      draggableArea.removeEventListener("pointermove", onPointerMove);
      draggableArea.removeEventListener("pointerup", onPointerUp);
      draggableArea.removeEventListener("pointercancel", onPointerCancel);
      draggableArea.removeEventListener("wheel", onWheel);
      draggableArea.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", draw);
    };
  }, []);

  return (
    <section
      id="experience-design"
      className="relative"
      style={{
        backgroundColor: "var(--color-paper)",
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
            role="slider"
            tabIndex={0}
            aria-label={t("xd.handle.alt")}
            aria-orientation="horizontal"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={70}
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
              alt=""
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
              <p 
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
              </p>
              <p 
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
              </p>
              <p 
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
              </p>
              <p 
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
              </p>
              <p 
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
              </p>
              <p 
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
              </p>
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
              boxShadow: 'inset 0 0 30px rgba(26, 15, 2, 0.07), 0 4px 8px rgba(0, 0, 0, 0.2)'
            }}
          >
            {/* Botanical corner */}
            <span className="orn-corner orn-corner-tl" aria-hidden="true" style={{ top: 8, left: 8, background: "rgba(26, 15, 2, 0.55)" }} />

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
                  <span className="orn-fleuron" aria-hidden="true" style={{ fontSize: '0.8rem', background: 'rgba(21,12,42,0.88)' }} />
                  <span>{t("xd.label")}</span>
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
                    <p className="text-display text-4xl sm:text-6xl lg:text-8xl font-black" style={{
                      color: '#2c1810',
                      letterSpacing: "-0.03em",
                      textTransform: "uppercase",
                      lineHeight: 1,
                      textShadow: '3px 3px 6px rgba(0,0,0,0.7), 0 0 40px rgba(0, 0, 0, 0.8), 0 0 80px rgba(0, 0, 0, 0.4)',  /* Dark shadow glow */
                      fontSize: isMobile ? '2rem' : undefined
                    }}>
                      {t("xd.title")}
                    </p>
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
                    <p className="text-display text-4xl sm:text-6xl lg:text-8xl font-black" style={{
                      color: '#2c1810',
                      letterSpacing: "-0.03em",
                      textTransform: "uppercase",
                      lineHeight: 1,
                      textShadow: '3px 3px 6px rgba(0,0,0,0.7), 0 0 40px rgba(0, 0, 0, 0.8), 0 0 80px rgba(0, 0, 0, 0.4)',  /* Dark shadow glow */
                      fontSize: isMobile ? '2rem' : undefined
                    }}>
                      {t("xd.title")}
                    </p>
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
              <span className="orn-flourish" aria-hidden="true" style={{ color: 'rgba(26, 15, 2, 0.8)', marginInline: 0, marginBottom: '2rem', width: 'min(100%, 16rem)' }} />
              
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
              <span className="orn-flourish" aria-hidden="true" style={{ color: 'rgba(26, 15, 2, 0.8)', marginInline: 0, marginTop: '2rem', width: 'min(100%, 16rem)' }} />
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
