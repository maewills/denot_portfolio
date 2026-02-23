"use client";

import React, { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";

const HTMLFlipBook = dynamic(() => import("react-pageflip"), {
  ssr: false,
  loading: () => <div>Loading book...</div>
});
import { projects } from "@/data/projects";
import { Project } from "@/types";
import { CaseStudyModal } from "./CaseStudyModal";
import { ElegantModal } from "./ElegantModal";
import type { ElegantAnimationType } from "./ElegantModal";
import Image from "next/image";

/* ── Illustration map ──────────────────────────────────────────────────────── */
const ILLUS: Record<Project["illustration"], [string, string]> = {
  ghost:   ["/ghost%201.png",   "/ghost%202.png"],
  moon:    ["/moon.png",        "/moon.png"],
  cat:     ["/cat%201.png",     "/cat%202.png"],
  pumpkin: ["/pumpkin%201.png", "/pumpkin%202.png"],
};


/* ── Book Component matching the demo style ─────────────────────────────────────────────────── */
export function ProfessionalBook() {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [isElegantModalOpen, setIsElegantModalOpen] = useState(false);
  const [selectedAnimation, setSelectedAnimation] = useState<ElegantAnimationType>('ripple');
  const modalButtonRef = useRef<HTMLButtonElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const bookRef = useRef<any>(null);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (bookRef.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pageFlip = (bookRef.current as any).pageFlip();
      
      const handlePageChange = (e: any) => {
        console.log('Page changed to:', e.data);
        setCurrentPage(e.data);
      };
      
      // Try different event names
      pageFlip.on('flip', handlePageChange);
      pageFlip.on('changePage', handlePageChange);
      pageFlip.on('update', handlePageChange);
      
      return () => {
        pageFlip.off('flip', handlePageChange);
        pageFlip.off('changePage', handlePageChange);
        pageFlip.off('update', handlePageChange);
      };
    }
  }, []);

  const goToNextPage = () => {
    if (bookRef.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (bookRef.current as any).pageFlip().flipNext();
    }
  };

  const goToPrevPage = () => {
    if (bookRef.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (bookRef.current as any).pageFlip().flipPrev();
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#ECDBA9', 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center',
      padding: 'clamp(60px, 18vw, 80px)',
      fontFamily: 'var(--font-serif)'
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '30px', width: '100%', maxWidth: '100%', position: 'relative' }}
        onMouseDown={() => {
          if (currentPage === 0) {
            setCurrentPage(1);
          }
        }}>
        <HTMLFlipBook 
          ref={bookRef} 
        width={isMobile ? 140 : 370} 
        height={isMobile ? 200 : 500}
        maxShadowOpacity={0.1}
        drawShadow={true}
        showCover={true}
        size='fixed'
        className="antique-book"
        style={{}}
        startPage={0}
        minWidth={isMobile ? 120 : 280}
        minHeight={isMobile ? 180 : 350}
        maxWidth={isMobile ? 160 : 800}
        maxHeight={isMobile ? 240 : 600}
        flippingTime={600}
        useMouseEvents={true}
        swipeDistance={30}
        showPageCorners={true}
        mobileScrollSupport={true}
        usePortrait={false}
        startZIndex={1}
        autoSize={false}
        clickEventForward={true}
        disableFlipByClick={false}
        onFlip={(e: any) => {
          console.log('Flip event:', e);
          setCurrentPage(e.data);
        }}
      >
        {/* Cover Page */}
        <div className="page antique-cover" style={{ background: 'transparent' }}>
          <div className="page-content cover" style={{
            background: 'linear-gradient(135deg, #8B4513 0%, #654321 50%, #8B4513 100%)',
            color: '#f4e4d4',
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '30px',
            textAlign: 'center',
            borderRadius: '3px',
            border: '2px solid #5a3825',
            boxShadow: 'inset 0 0 30px rgba(0,0,0,0.3), 0 8px 16px rgba(0,0,0,0.4)',
            position: 'relative',
            transform: 'perspective(1000px) rotateY(0deg)',
            transformStyle: 'preserve-3d',
          }}>
            {/* Book Spine */}
            <div style={{
              position: 'absolute',
              left: '-20px',
              top: '0',
              width: '20px',
              height: '100%',
              background: 'linear-gradient(90deg, #4a2c17 0%, #654321 50%, #4a2c17 100%)',
              borderRadius: '3px 0 0 3px',
              border: '2px solid #5a3825',
              borderRight: 'none',
              boxShadow: 'inset -2px 0 8px rgba(0,0,0,0.4), -4px 0 12px rgba(0,0,0,0.3)',
              transform: 'rotateY(-15deg)',
              transformOrigin: 'right center',
            }}>
              {/* Spine text */}
              <div style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%) rotate(-90deg)',
                fontSize: '0.8rem',
                fontWeight: 'bold',
                letterSpacing: '2px',
                color: '#f4e4d4',
                textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
                whiteSpace: 'nowrap',
              }}>
                PORTFOLIO
              </div>
            </div>

            {/* Page edges (visible from right side) */}
            <div style={{
              position: 'absolute',
              right: '-8px',
              top: '0',
              width: '8px',
              height: '100%',
              background: 'linear-gradient(90deg, #f0ddb0 0%, #e8ceaa 50%, #f0ddb0 100%)',
              borderRadius: '0 3px 3px 0',
              border: '1px solid rgba(139, 69, 19, 0.2)',
              borderLeft: 'none',
              boxShadow: 'inset 2px 0 4px rgba(26,15,2,0.1), 2px 0 6px rgba(0,0,0,0.15)',
              transform: 'rotateY(5deg)',
              transformOrigin: 'left center',
            }}>
              {/* Individual page lines */}
              {[...Array(20)].map((_, i) => (
                <div key={i} style={{
                  position: 'absolute',
                  left: '0',
                  top: `${i * 5}%`,
                  width: '100%',
                  height: '1px',
                  background: 'rgba(26,15,2,0.05)',
                }} />
              ))}
            </div>

            {/* Book cover texture overlay */}
            <div style={{
              position: 'absolute',
              inset: '0',
              background: 'repeating-linear-gradient(90deg, transparent, transparent 3px, rgba(0,0,0,0.03) 3px, rgba(0,0,0,0.03) 6px)',
              borderRadius: '3px',
            }} />
            <div style={{
              position: 'absolute',
              inset: '0',
              background: 'repeating-linear-gradient(0deg, transparent, transparent 3px, rgba(0,0,0,0.02) 3px, rgba(0,0,0,0.02) 6px)',
              borderRadius: '3px',
            }} />

            {/* Leather-like texture */}
            <div style={{
              position: 'absolute',
              inset: '0',
              background: 'radial-gradient(ellipse at 30% 40%, rgba(139, 69, 19, 0.1) 0%, transparent 50%), radial-gradient(ellipse at 70% 60%, rgba(101, 67, 33, 0.1) 0%, transparent 50%)',
              borderRadius: '3px',
            }} />

            {/* Embossed border effect */}
            <div style={{
              position: 'absolute',
              inset: '12px',
              border: '1px solid rgba(244, 228, 212, 0.2)',
              borderRadius: '2px',
              boxShadow: 'inset 0 0 10px rgba(0,0,0,0.2)',
            }} />
            
            <div style={{ position: 'relative', zIndex: 1 }}>
              {/* Central emblem with 3D effect */}
              <div style={{
                width: '80px',
                height: '80px',
                border: '3px solid #f4e4d4',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '20px',
                background: 'rgba(139, 69, 19, 0.3)',
                boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.4), 0 4px 12px rgba(0,0,0,0.3)',
                transform: 'perspective(200px) translateZ(10px)',
              }}>
                <span style={{ 
                  fontSize: '2rem', 
                  fontWeight: 'bold', 
                  letterSpacing: '2px',
                  textShadow: '2px 2px 4px rgba(0,0,0,0.6)',
                  transform: 'perspective(100px) translateZ(5px)'
                }}>PD</span>
              </div>
              <h1 style={{ 
                fontSize: '2.2rem', 
                marginBottom: '15px', 
                fontFamily: 'var(--font-display)',
                textShadow: '3px 3px 6px rgba(0,0,0,0.7)',
                letterSpacing: '1px',
                transform: 'perspective(100px) translateZ(3px)'
              }}>
                Portfolio
              </h1>
              <p style={{ 
                fontSize: '1rem', 
                opacity: 0.9, 
                fontFamily: 'var(--font-sans)',
                fontStyle: 'italic',
                textShadow: '2px 2px 4px rgba(0,0,0,0.6)',
                transform: 'perspective(100px) translateZ(2px)'
              }}>
                A Collection of Works
              </p>
            </div>
          </div>
        </div>

        {/* Project Pages - Left and Right Page Spreads */}
        {projects.map((project, index) => {
          const [src] = ILLUS[project.illustration];
          
          // Left page - Illustration
          const leftPage = (
            <div className="page antique-page left-page" key={`${project.name}-left`}>
              <div className="page-content left-content" style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 'clamp(1rem, 4vw, 2.5rem) clamp(1rem, 3vw, 2rem)',
                background: 'linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d8bc80 100%)',
                borderRadius: '3px 0 0 3px',
                boxShadow: 'inset -12px 0 30px rgba(26,15,2,0.07), 0 4px 8px rgba(0,0,0,0.2)',
                position: 'relative',
                border: '1px solid rgba(139, 69, 19, 0.1)',
                borderRight: '2px solid rgba(26,15,2,0.18)',
              }}>
                {/* Paper texture overlay - only horizontal lines */}
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26,15,2,0.04) 30px)',
                  borderRadius: '3px 0 0 3px',
                  pointerEvents: 'none',
                }} />
                
                {/* Corner decorations - more prominent */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  right: '12px',
                  height: '1px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                
                {/* Bottom corner decorations */}
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  right: '12px',
                  height: '1px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  right: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                
                <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', width: '100%', display: isMobile ? 'flex' : 'block', flexDirection: 'column', height: isMobile ? '100%' : 'auto' }}>
                  {/* Page number with diamonds - exact styling */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: isMobile ? '4px' : '8px',
                    marginBottom: isMobile ? '8px' : '30px',
                    fontSize: isMobile ? '0.5rem' : '0.6rem',
                    color: '#d2691e',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    letterSpacing: '0.24em',
                    textTransform: 'uppercase',
                    marginTop: isMobile ? 'auto' : '0',
                  }}>
                    <span style={{ fontSize: isMobile ? '0.6rem' : '0.7rem' }}>◆</span>
                    <span>{String(index + 1).padStart(2, '0')} OF {String(projects.length).padStart(2, '0')}</span>
                    <span style={{ fontSize: isMobile ? '0.6rem' : '0.7rem' }}>◆</span>
                  </div>

                  {/* Illustration with shadow */}
                  <div style={{
                    position: 'relative',
                    display: 'inline-block',
                    marginBottom: isMobile ? '8px' : '30px',
                  }}>
                    <Image
                      src={src}
                      alt={project.name}
                      width={isMobile ? 120 : 160}
                      height={isMobile ? 120 : 160}
                      unoptimized
                      style={{
                        objectFit: 'contain',
                        filter: 'drop-shadow(0 8px 16px rgba(26,15,2,0.15))',
                      }}
                    />
                  </div>

                  {/* Project title - exact font and spacing */}
                  <h3 style={{
                    fontSize: isMobile ? '1rem' : '1.5rem',
                    color: '#2c1810',
                    letterSpacing: '-0.02em',
                    lineHeight: 1,
                    fontFamily: 'var(--font-display)',
                    marginBottom: '8px',
                    fontWeight: 'normal',
                  }}>
                    {project.name}
                  </h3>
                  
                  {/* Year and role - exact styling */}
                  <p style={{
                    fontSize: isMobile ? '0.5rem' : '0.6rem',
                    color: '#6b4423',
                    fontFamily: 'var(--font-sans)',
                    letterSpacing: '0.1em',
                  }}>
                    {project.year} · {project.role}
                  </p>
                </div>
                
                              </div>
            </div>
          );

          // Right page - Details
          const rightPage = (
            <div className="page antique-page right-page" key={`${project.name}-right`}>
              <div className="page-content right-content" style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                padding: 'clamp(1rem, 3vw, 2rem) clamp(1rem, 3vw, 2.2rem)',
                background: 'linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d8bc80 100%)',
                borderRadius: '0 3px 3px 0',
                boxShadow: 'inset 10px 0 28px rgba(26,15,2,0.07), 0 4px 8px rgba(0,0,0,0.2)',
                position: 'relative',
                border: '1px solid rgba(139, 69, 19, 0.2)',
                borderLeft: '2px solid rgba(26,15,2,0.18)',
              }}>
                {/* Paper texture overlay - only horizontal lines */}
                <div style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26,15,2,0.04) 30px)',
                  borderRadius: '0 3px 3px 0',
                  pointerEvents: 'none',
                }} />
                
                {/* Corner decorations - more prominent */}
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  right: '12px',
                  height: '1px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                
                {/* Bottom corner decorations */}
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  right: '12px',
                  height: '1px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  right: '12px',
                  width: '1px',
                  height: '15px',
                  background: 'rgba(139, 69, 19, 0.3)',
                }} />
                
                <div style={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <p style={{ 
                    marginBottom: '0.75rem', 
                    fontSize: isMobile ? '0.45rem' : '0.55rem', 
                    color: 'var(--color-ash)', 
                    letterSpacing: '0.2em', 
                    textTransform: 'uppercase',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    — Case Study
                  </p>

                  <h4 style={{
                    fontStyle: 'italic',
                    fontSize: isMobile ? '0.9rem' : '1.1rem',
                    color: 'var(--color-ink)',
                    lineHeight: 1.3,
                    marginBottom: '0.75rem',
                    fontFamily: 'var(--font-display)',
                  }}>
                    &ldquo;{project.tagline}&rdquo;
                  </h4>

                  <div style={{ 
                    height: '1px', 
                    background: 'linear-gradient(90deg, var(--color-rule), transparent)', 
                    opacity: 0.55,
                    marginBottom: '0.75rem',
                  }} />

                  <div style={{ marginBottom: '0.75rem', display: isMobile ? 'none' : 'block' }}>
                    <p style={{ 
                      marginBottom: '0.25rem', 
                      fontSize: isMobile ? '0.45rem' : '0.55rem', 
                      color: 'var(--color-pumpkin)', 
                      letterSpacing: '0.2em', 
                      textTransform: 'uppercase',
                      fontFamily: 'var(--font-sans)',
                    }}>
                      The Problem
                    </p>
                    <p style={{ 
                      fontSize: isMobile ? '0.6rem' : '0.7rem', 
                      color: 'var(--color-charcoal)', 
                      lineHeight: 1.5,
                      fontFamily: 'var(--font-sans)',
                    }}>
                      {project.problem}
                    </p>
                  </div>

                  <div style={{ marginBottom: '0.75rem', flex: 1, display: isMobile ? 'none' : 'block' }}>
                    <p style={{ 
                      marginBottom: '0.5rem', 
                      fontSize: isMobile ? '0.45rem' : '0.55rem', 
                      color: 'var(--color-pumpkin)', 
                      letterSpacing: '0.2em', 
                      textTransform: 'uppercase',
                      fontFamily: 'var(--font-sans)',
                    }}>
                      Outcomes
                    </p>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {project.outcomes.slice(0, 2).map((outcome, i) => (
                        <li key={i} style={{ 
                          display: 'flex', 
                          alignItems: 'flex-start', 
                          gap: '0.5rem',
                          fontSize: isMobile ? '0.55rem' : '0.65rem', 
                          color: 'var(--color-charcoal)', 
                          lineHeight: 1.4,
                          marginBottom: '0.25rem',
                          fontFamily: 'var(--font-sans)',
                        }}>
                          <span style={{ color: 'var(--color-pumpkin)', flexShrink: 0, marginTop: '0.1em' }}>✦</span>
                          {outcome}
                        </li>
                      ))}
                    </ul>
                    
                    {/* Ripple Modal Button */}
                    <div style={{ marginTop: '1rem' }}>
                      <button
                        ref={modalButtonRef}
                        onClick={() => setIsElegantModalOpen(true)}
                        className="btn btn-secondary btn-large btn-arrow"
                        style={{
                          width: '100%',
                          fontSize: isMobile ? '0.8rem' : '0.9rem',
                          padding: isMobile ? '0.8rem 1.5rem' : '1rem 2rem',
                          borderRadius: '0px',
                          border: `2px solid var(--color-moon)`,
                          color: 'var(--color-moon)',
                          fontFamily: 'var(--font-sans)',
                          fontWeight: '500',
                          letterSpacing: '0.05em',
                          textTransform: 'uppercase',
                          background: 'rgba(212, 184, 96, 0.1)',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = 'var(--color-moon)';
                          e.currentTarget.style.color = 'var(--color-paper)';
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = 'rgba(212, 184, 96, 0.1)';
                          e.currentTarget.style.color = 'var(--color-moon)';
                        }}
                      >
                        View Animation Details
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginBottom: '0.75rem' }}>
                    {project.stack.slice(0, 3).map((tech) => (
                      <span key={tech} style={{ 
                        fontSize: isMobile ? '0.4rem' : '0.5rem', 
                        color: 'var(--color-ash)', 
                        border: '1px solid var(--color-rule)', 
                        padding: '0.1rem 0.3rem',
                        fontFamily: 'var(--font-sans)',
                      }}>
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );

          return [leftPage, rightPage];
        }).flat()}
      </HTMLFlipBook>

      {/* Left Side Clickable Area */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: isMobile ? '50%' : '40%',
          height: '100%',
          zIndex: 1,
          pointerEvents: currentPage === 0 ? 'auto' : 'none',
          cursor: currentPage === 0 ? 'pointer' : 'default',
        }}
        onMouseDown={(e) => {
          console.log('Left area clicked!');
          e.stopPropagation();
          if (currentPage === 0) {
            goToNextPage();
            setCurrentPage(1);
          }
        }}
      />

      {/* Animated Pointer with OPEN text */}
      <button
        style={{
          position: 'absolute',
          top: 'calc(50% - 40px)',
          left: isMobile ? '-40px' : '15%',
          transform: 'translateY(-50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '10px',
          zIndex: 10,
          animation: currentPage === 0 ? 'bounce 2s infinite' : 'none',
          pointerEvents: currentPage === 0 ? 'auto' : 'none',
          opacity: currentPage === 0 ? 1 : 0,
          cursor: currentPage === 0 ? 'pointer' : 'default',
          background: 'transparent',
          border: 'none',
          padding: 0,
        }}
        onMouseDown={(e) => {
          console.log('Button clicked!');
          e.stopPropagation();
          if (currentPage === 0) {
            goToNextPage();
            setCurrentPage(1);
          }
        }}
      >
        <Image
          src="/pointer.png"
          alt="Pointer finger"
          width={isMobile ? 80 : 120}
          height={isMobile ? 80 : 120}
          unoptimized
          style={{
            objectFit: 'contain',
            filter: 'drop-shadow(2px 4px 6px rgba(0,0,0,0.3))',
            transform: 'rotate(15deg)',
            pointerEvents: 'none',
          }}
        />
        <div style={{
          fontSize: isMobile ? '0.9rem' : '1.1rem',
          fontWeight: 'bold',
          color: '#8B4513',
          fontFamily: 'var(--font-display)',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
          textShadow: '1px 1px 2px rgba(0,0,0,0.2)',
          pointerEvents: 'none',
        }}>
          OPEN
        </div>
      </button>

      <CaseStudyModal project={activeProject} onClose={() => setActiveProject(null)} />
      
      {/* Elegant Modal */}
      <ElegantModal
        isOpen={isElegantModalOpen}
        onClose={() => setIsElegantModalOpen(false)}
        title="Ripple Animation"
        animationType={selectedAnimation}
        buttonRef={modalButtonRef}
      >
        <div className="modal-ripple-body">
          <div className="modal-ripple-page-header">
            <div className="modal-ripple-chapter">
              <span className="modal-ripple-diamond">◆</span>
              <span>CHAPTER 01</span>
              <span className="modal-ripple-diamond">◆</span>
            </div>
            
            <div className="modal-ripple-page-number">
              <span className="modal-ripple-diamond">◆</span>
              <span>01 OF 05</span>
              <span className="modal-ripple-diamond">◆</span>
            </div>
          </div>

          <div className="modal-ripple-content-layout">
            <div className="modal-ripple-icon-section">
              <div className="modal-ripple-icon">💧</div>
              
              <h3 className="modal-ripple-animation-title">Ripple</h3>
              
              <p className="modal-ripple-subtitle">
                Elegant Animation · Modal Design
              </p>
            </div>

            <div className="modal-ripple-details-section">
              <p className="modal-ripple-case-study-label">
                — Case Study
              </p>

              <h4 className="modal-ripple-case-study-title">
                &ldquo;The Art of Ripple Animation&rdquo;
              </h4>

              <div className="modal-ripple-divider"></div>

              <div style={{ marginBottom: '1.5rem' }}>
                <p className="modal-ripple-section-label">
                  The Technique
                </p>
                <p className="modal-ripple-section-content">
                  Clean, minimal animation with subtle particle effects that create a peaceful, water-like expansion from the button origin, embodying simplicity and elegance.
                </p>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <p className="modal-ripple-section-label">
                  Key Features
                </p>
                <ul className="modal-ripple-features-list">
                  <li className="modal-ripple-feature-item">
                    <span className="modal-ripple-feature-bullet">✦</span>
                    80 transparent floating particles
                  </li>
                  <li className="modal-ripple-feature-item">
                    <span className="modal-ripple-feature-bullet">✦</span>
                    5% opacity modal entrance
                  </li>
                  <li className="modal-ripple-feature-item">
                    <span className="modal-ripple-feature-bullet">✦</span>
                    Clean, minimal aesthetic
                  </li>
                </ul>
              </div>

              <div className="modal-ripple-tech-tags">
                <span className="modal-ripple-tech-tag">GSAP</span>
                <span className="modal-ripple-tech-tag">React</span>
                <span className="modal-ripple-tech-tag">Animation</span>
                <span className="modal-ripple-tech-tag">Modal Design</span>
              </div>
            </div>
          </div>
        </div>
      </ElegantModal>

      {/* Global Styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
        /* 3D Book Effects */
        .antique-book {
          transform-style: preserve-3d;
          perspective: 1000px;
        }
        
        .antique-book .antique-cover:hover {
          transform: translateY(-5px) rotateX(2deg);
          transition: all 0.3s ease;
        }
        
        .antique-book .page-content {
          transform-style: preserve-3d;
          backface-visibility: hidden;
        }
        
        /* Page styling */
        .antique-book .page {
          background: transparent !important;
          box-shadow: none !important;
        }

        .antique-book .antique-cover {
          filter: brightness(0.95) contrast(0.95);
        }

        .antique-cover {
          filter: brightness(0.9) contrast(1.1);
        }

        /* Remove shiny reflections from flip book */
        .antique-book .stf__page {
          background: transparent !important;
          box-shadow: none !important;
        }

        .antique-book .stf__item {
          background: transparent !important;
          box-shadow: none !important;
        }

        /* Remove glossy effects from pages */
        .antique-book .stf__item--hard {
          background: linear-gradient(225deg, #e8d4b0 0%, #dcc4a0 100%) !important;
          filter: brightness(0.65) saturate(0.5) contrast(0.75) !important;
          box-shadow: none !important;
        }

        /* Aggressive glare removal during flip */
        .antique-book .stf__item.flipping,
        .antique-book .stf__item.flipping * {
          filter: brightness(0.6) saturate(0.4) contrast(0.7) !important;
          box-shadow: none !important;
          -webkit-box-reflect: none !important;
        }

        /* Remove all shadows and highlights */
        .antique-book .stf__shadow,
        .antique-book .stf__shadow--left,
        .antique-book .stf__shadow--right {
          opacity: 0 !important;
          display: none !important;
        }

        /* Remove any glossy pseudo-elements */
        .antique-book .stf__item::before,
        .antique-book .stf__item::after,
        .antique-book .stf__page::before,
        .antique-book .stf__page::after {
          display: none !important;
          content: none !important;
        }

        /* Matte overlay for all pages */
        .antique-book .stf__page {
          filter: brightness(1.0) saturate(0.9) contrast(0.95) !important;
          box-shadow: none !important;
        }

        /* Remove device level shine */
        .antique-book .stf__device,
        .antique-book .stf__device * {
          filter: brightness(0.85) saturate(0.6) !important;
          box-shadow: none !important;
        }

        /* Force matte appearance */
        .antique-book .stf__item,
        .antique-book .stf__page,
        .antique-book .stf__device {
          -webkit-box-reflect: none !important;
          box-reflect: none !important;
          text-shadow: none !important;
        }

        /* Pointer animations */
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% {
            transform: translateY(-50%) translateX(0);
          }
          40% {
            transform: translateY(-50%) translateX(10px);
          }
          60% {
            transform: translateY(-50%) translateX(5px);
          }
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
        }
        `
      }} />
        
        {/* Navigation Arrows */}
        <div style={{ 
          display: 'flex', 
          gap: isMobile ? '20px' : '40px', 
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: isMobile ? '20px' : '30px'
        }}>
          <button
            onClick={goToPrevPage}
            style={{
              background: 'transparent',
              border: `2px solid #8B4513`,
              borderRadius: '0px',
              width: isMobile ? '40px' : '50px',
              height: isMobile ? '40px' : '50px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#8B4513',
              fontSize: isMobile ? '1rem' : '1.2rem',
              fontWeight: '300',
              fontFamily: 'var(--font-serif)',
              boxShadow: 'none',
              transition: 'all 0.2s ease',
              letterSpacing: '0.05em',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#8B4513';
              e.currentTarget.style.color = '#f4e4d4';
              e.currentTarget.style.transform = 'translateX(-2px)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#8B4513';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            ←
          </button>
          
          {!isMobile && (
            <div style={{
              color: '#2c1810',
              fontSize: '0.85rem',
              fontFamily: 'var(--font-sans)',
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              opacity: 0.7,
            }}>
              Navigate
            </div>
          )}
          
          <button
            onClick={goToNextPage}
            style={{
              background: 'transparent',
              border: `2px solid #8B4513`,
              borderRadius: '0px',
              width: isMobile ? '40px' : '50px',
              height: isMobile ? '40px' : '50px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#8B4513',
              fontSize: isMobile ? '1rem' : '1.2rem',
              fontWeight: '300',
              fontFamily: 'var(--font-serif)',
              boxShadow: 'none',
              transition: 'all 0.2s ease',
              letterSpacing: '0.05em',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = '#8B4513';
              e.currentTarget.style.color = '#f4e4d4';
              e.currentTarget.style.transform = 'translateX(2px)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#8B4513';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
