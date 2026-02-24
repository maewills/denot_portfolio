"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

export function BeforeAfterSlider() {
  const beforeAfterWrapRef = useRef<HTMLDivElement>(null);
  const afterImgWrapRef = useRef<HTMLDivElement>(null);
  const draggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const beforeAfterWrap = beforeAfterWrapRef.current;
    const afterImgWrap = afterImgWrapRef.current;
    const dragger = draggerRef.current;
    
    if (!beforeAfterWrap || !afterImgWrap || !dragger) return;

    // Register Draggable plugin if available
    if (gsap.Draggable) {
      const draggable = gsap.Draggable.create(dragger, {
        type: "x",
        bounds: beforeAfterWrap,
        onDrag: function () {
          const x = beforeAfterWrap.offsetWidth / 2 - gsap.getProperty(this.target, "x");
          afterImgWrap.style.clipPath = `inset(0px ${x}px 0px 0px)`;
        },
      });

      // Set initial position to 75%
      const rect = beforeAfterWrap.getBoundingClientRect();
      const initialX = rect.width * 0.25; // 75% from left = 25% from center
      gsap.set(dragger, { x: initialX });
      
      // Initial animation
      gsap.fromTo(dragger, 
        { x: initialX },
        { 
          x: initialX,
          duration: 1.5,
          ease: "power3.out",
          delay: 0.5
        }
      );

      return () => {
        draggable[0]?.kill();
      };
    } else {
      // Fallback implementation if Draggable plugin is not available
      let isDragging = false;
      let startX = 0;

      // Set initial position to 75%
      const rect = beforeAfterWrap.getBoundingClientRect();
      const initialX = rect.width * 0.25; // 75% from left = 25% from center
      gsap.set(dragger, { x: initialX });
      afterImgWrap.style.clipPath = `inset(0px ${rect.width * 0.25}px 0px 0px)`;

      // Initial animation
      gsap.fromTo(dragger, 
        { x: initialX },
        { 
          x: initialX,
          duration: 1.5,
          ease: "power3.out",
          delay: 0.5
        }
      );

      const handleMouseDown = (e: MouseEvent) => {
        isDragging = true;
        startX = e.clientX;
      };

      const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging) return;
        
        const rect = beforeAfterWrap.getBoundingClientRect();
        const currentX = e.clientX - rect.left;
        const clampedX = Math.max(0, Math.min(rect.width, currentX));
        
        gsap.set(dragger, { x: clampedX - rect.width / 2 });
        
        const x = rect.width / 2 - (clampedX - rect.width / 2);
        afterImgWrap.style.clipPath = `inset(0px ${x}px 0px 0px)`;
      };

      const handleMouseUp = () => {
        isDragging = false;
      };

      dragger.addEventListener('mousedown', handleMouseDown);
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);

      return () => {
        dragger.removeEventListener('mousedown', handleMouseDown);
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, []);

  return (
    <section 
      className="relative min-h-screen overflow-hidden"
      style={{ 
        backgroundColor: "var(--color-paper)",
        borderTop: "1px solid var(--color-rule)",
        borderBottom: "1px solid var(--color-rule)",
      }}
    >
      {/* Slider Content - full width without container padding */}
      <div style={{ position: 'relative', width: '100%', height: '70vh' }}>
          <div className="before-after-outer" style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh'
          }}>
        <div 
          ref={beforeAfterWrapRef}
          className="before-after-wrap"
          style={{
            width: '100%',
            height: '100%',
            position: 'relative'
          }}
        >
          {/* Dragger */}
          <div 
            ref={draggerRef}
            className="dragger"
            style={{
              zIndex: 2,
              width: '2px',
              height: '100%',
              backgroundColor: '#2c1810',
              borderRadius: '15px',
              justifyContent: 'space-around',
              alignItems: 'center',
              display: 'flex',
              position: 'absolute',
              top: '0%',
              bottom: '0%',
              left: '50%',
              right: 'auto',
              cursor: 'grab'
            }}
          >
            <div 
              className="dragger-inner"
              style={{
                width: '3rem',
                height: '3rem',
                backgroundColor: '#f0ddb0',
                borderRadius: '0px',
                justifyContent: 'center',
                alignItems: 'center',
                display: 'flex',
                position: 'absolute',
                border: '2px solid #2c1810',
                transform: 'translate(-50%, -50%)',
                cursor: 'grab',
                transition: 'all 0.3s ease',
                top: '50%',
                left: '50%'
              }}
            >
              <div style={{
                display: 'flex',
                flexDirection: 'row',
                gap: '8px',
                alignItems: 'center'
              }}>
                {/* Left arrow pointing outward */}
                <div style={{ 
                  width: '0', 
                  height: '0', 
                  borderLeft: '6px solid transparent',
                  borderRight: '6px solid transparent',
                  borderTop: '8px solid #2c1810',
                  transform: 'rotate(90deg)'
                }}></div>
                {/* Right arrow pointing outward */}
                <div style={{ 
                  width: '0', 
                  height: '0', 
                  borderLeft: '6px solid transparent',
                  borderRight: '6px solid transparent',
                  borderTop: '8px solid #2c1810',
                  transform: 'rotate(-90deg)'
                }}></div>
              </div>
            </div>
          </div>

          {/* Before Side - Purple Typography */}
          <div 
            className="img-wrap is-before"
            style={{
              position: 'relative',
              overflow: 'hidden',
              position: 'absolute',
              top: '0%',
              bottom: '0%',
              left: '0%',
              right: '0%',
              backgroundColor: 'rgba(21,12,42,0.88)'
            }}
          >
            <div className="text-right" style={{ maxWidth: '98%', marginRight: '2rem', paddingTop: '60px' }}>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(8rem, 20vw, 16rem)',
                  color: 'white',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 80px rgba(255,255,255,0.1)',
                  lineHeight: '0.65',
                  marginBottom: '0.5rem',
                  transform: 'perspective(500px) rotateY(-2deg)',
                  fontWeight: '900'
                }}
              >
                BUILDING
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(10rem, 22vw, 18rem)',
                  color: 'white',
                  letterSpacing: '-0.05em',
                  textTransform: 'uppercase',
                  textShadow: '0 8px 40px rgba(0,0,0,0.4), 0 0 120px rgba(255,255,255,0.15)',
                  lineHeight: '0.55',
                  marginBottom: '0.25rem',
                  transform: 'perspective(500px) rotateY(2deg)',
                  fontWeight: '900',
                  background: 'linear-gradient(45deg, #ffffff 0%, rgba(255,255,255,0.9) 50%, rgba(255,255,255,0.8) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}
              >
                WORLDS
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(6rem, 16vw, 12rem)',
                  color: 'rgba(255,255,255,0.95)',
                  letterSpacing: '-0.03em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3)',
                  lineHeight: '0.7',
                  transform: 'perspective(500px) rotateY(-1deg)',
                  fontWeight: '800',
                  marginTop: '1rem'
                }}
              >
                TO LOSE
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(7rem, 18vw, 14rem)',
                  color: 'rgba(255,255,255,0.85)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                  lineHeight: '0.65',
                  transform: 'perspective(500px) rotateY(1deg)',
                  fontWeight: '800'
                }}
              >
                YOUR
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(7rem, 18vw, 14rem)',
                  color: 'rgba(255,255,255,0.85)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                  lineHeight: '0.65',
                  transform: 'perspective(500px) rotateY(1deg)',
                  fontWeight: '800'
                }}
              >
                SELF
              </h1>
              <h1 
                className="text-display font-black leading-none"
                style={{
                  fontSize: 'clamp(7rem, 18vw, 14rem)',
                  color: 'rgba(255,255,255,0.85)',
                  letterSpacing: '-0.04em',
                  textTransform: 'uppercase',
                  textShadow: '0 6px 30px rgba(0,0,0,0.3), 0 0 60px rgba(255,255,255,0.2)',
                  lineHeight: '0.65',
                  transform: 'perspective(500px) rotateY(1deg)',
                  fontWeight: '800'
                }}
              >
                IN
              </h1>
            </div>
          </div>

          {/* After Side - Paper Slide */}
          <div 
            ref={afterImgWrapRef}
            className="img-wrap is-after"
            style={{
              position: 'relative',
              overflow: 'hidden',
              position: 'absolute',
              top: '0%',
              bottom: '0%',
              left: '0%',
              right: '0%',
              clipPath: 'inset(0 25% 0 0)',
              flexFlow: 'column',
              justifyContent: 'center',
              alignItems: 'flex-start',
              display: 'flex',
              background: 'rgba(212, 82, 10, 0.7)',
              backgroundImage: 'linear-gradient(135deg, rgba(212, 82, 10, 0.7) 0%, rgba(196, 78, 10, 0.7) 40%, rgba(180, 72, 10, 0.7) 100%)',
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
              left: '2rem',
              transform: 'translateY(-50%)'
            }}>
              <div className="space-y-8">
                {/* Page number */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  gap: '8px',
                  marginBottom: '30px',
                  fontSize: '0.6rem',
                  color: '#d2691e',
                  fontFamily: 'system-ui, -apple-system, sans-serif',
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase'
                }}>
                  <span style={{ fontSize: '0.7rem' }}>◆</span>
                  <span>01 OF 02</span>
                  <span style={{ fontSize: '0.7rem' }}>◆</span>
                </div>
                
                <div className="text-caption tracking-widest uppercase" style={{
                  color: '#2c1810'
                }}>
                  DENOT
                </div>
                <h1 className="text-display text-6xl lg:text-8xl font-black" style={{
                  color: '#2c1810',
                  letterSpacing: "0.05em",
                  textTransform: "uppercase",
                  lineHeight: 1.1,
                  textShadow: '3px 3px 6px rgba(0,0,0,0.7)'
                }}>
                  Builds
                </h1>
                <p className="text-body text-xl lg:text-2xl max-w-md mx-auto" style={{
                  color: '#6b4423',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: 1.6,
                  textAlign: 'left'
                }}>
                  Digital spaces you can enter, explore, and remember.
                </p>
                
                <div className="space-y-4" style={{
                  color: '#6b4423',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: 1.6,
                  textAlign: 'left',
                  marginTop: '1rem'
                }}>
                  <p className="text-lg">If you're building something with a point of view.</p>
                  <p className="text-lg">If you want it to feel hand crafted.</p>
                  <p className="text-lg">If you want the story and the system to agree.</p>
                </div>
                
                <p className="text-body text-xl lg:text-2xl max-w-md mx-auto" style={{
                  color: '#2c1810',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: 1.6,
                  textAlign: 'left',
                  fontWeight: '500',
                  marginTop: '1rem'
                }}>
                  Denot is where that kind of work gets built.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}
