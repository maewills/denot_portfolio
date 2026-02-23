'use client'

import { useState, useRef, useEffect } from 'react'
import { gsap } from 'gsap'

export type ElegantAnimationType = 'bloom' | 'ripple' | 'orbital' | 'crystal' | 'aurora'

interface ElegantModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  animationType?: ElegantAnimationType
  buttonRef?: React.RefObject<HTMLButtonElement>
}

export function ElegantModal({ isOpen, onClose, title, children, animationType = 'bloom', buttonRef }: ElegantModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const particlesRef = useRef<HTMLDivElement>(null)
  const borderRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const timeline = gsap.timeline()
    
    // Get button position for animation origin
    const getButtonPosition = () => {
      if (!buttonRef?.current) return { x: 0, y: 0 }
      
      const button = buttonRef.current
      const rect = button.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      
      return {
        x: centerX - window.innerWidth / 2,
        y: centerY - window.innerHeight / 2
      }
    }
    
    const buttonPos = getButtonPosition()

    // Elegant particle systems
    const createElegantParticles = () => {
      if (!particlesRef.current) return
      
      particlesRef.current.innerHTML = ''
      
      switch (animationType) {
        case 'bloom':
          createBloomParticles()
          break
        case 'ripple':
          createRippleParticles()
          break
        case 'orbital':
          createOrbitalParticles()
          break
        case 'crystal':
          createCrystalParticles()
          break
        case 'aurora':
          createAuroraParticles()
          break
      }
    }

    const createBloomParticles = () => {
      const particleCount = 24
      
      for (let i = 0; i < particleCount; i++) {
        const petal = document.createElement('div')
        const angle = (i / particleCount) * Math.PI * 2
        const distance = 100
        
        petal.style.cssText = `
          position: absolute;
          width: 8px;
          height: 8px;
          background: radial-gradient(circle, rgba(212, 184, 96, 0.8) 0%, rgba(196, 82, 10, 0.4) 100%);
          border-radius: 50%;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          box-shadow: 0 0 20px rgba(212, 184, 96, 0.6);
        `
        particlesRef.current!.appendChild(petal)
        
        // Blooming flower pattern
        gsap.fromTo(petal,
          {
            scale: 0,
            opacity: 0,
            x: 0,
            y: 0
          },
          {
            scale: 1,
            opacity: 1,
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance,
            duration: 1.5,
            ease: "back.out(1.2)",
            delay: i * 0.05
          }
        )
        
        // Gentle floating
        gsap.to(petal, {
          x: `+=${Math.cos(angle) * 30}`,
          y: `+=${Math.sin(angle) * 30}`,
          opacity: 0.3,
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 1.5 + i * 0.05
        })
      }
    }

    const createRippleParticles = () => {
      const particleCount = 80 // Much more intense
      
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div')
        const size = Math.random() * 8 + 1 // Larger variety
        const startX = Math.random() * window.innerWidth
        const startY = Math.random() * window.innerHeight
        
        particle.style.cssText = `
          position: absolute;
          width: ${size}px;
          height: ${size}px;
          background: radial-gradient(circle, rgba(212, 184, 96, 0.9) 0%, rgba(196, 82, 10, 0.6) 100%);
          border-radius: 50%;
          left: ${startX}px;
          top: ${startY}px;
          pointer-events: none;
          opacity: 0;
          box-shadow: 0 0 ${size * 2}px rgba(212, 184, 96, 0.4);
        `
        particlesRef.current!.appendChild(particle)
        
        // Dramatic fade-in with scale burst
        gsap.fromTo(particle,
          {
            opacity: 0,
            scale: 0
          },
          {
            opacity: 0.2, // Reduced from 0.8 to 0.2
            scale: 1.5,
            duration: 0.8,
            ease: "back.out(1.7)",
            delay: Math.random() * 1.5
          }
        )
        
        // Scale back to normal
        gsap.to(particle, {
          scale: 1,
          duration: 0.4,
          ease: "power2.out",
          delay: 1.5 + Math.random() * 1.5
        })
        
        // Aggressive floating motion
        gsap.to(particle, {
          x: (Math.random() - 0.5) * 200,
          y: (Math.random() - 0.5) * 200,
          duration: 3 + Math.random() * 2,
          repeat: -1,
          yoyo: true,
          ease: "power2.inOut",
          delay: Math.random() * 2
        })
        
        // Fast pulsing
        gsap.to(particle, {
          opacity: 0.05, // Reduced from 0.1 to 0.05 (20% of 0.2)
          scale: 0.7,
          duration: 1 + Math.random(),
          repeat: -1,
          yoyo: true,
          ease: "power2.inOut",
          delay: Math.random() * 2
        })
        
        // Rotation for some particles
        if (Math.random() > 0.5) {
          gsap.to(particle, {
            rotation: 360,
            duration: 4 + Math.random() * 4,
            repeat: -1,
            ease: "none",
            delay: Math.random()
          })
        }
        
        // Occasional burst effect
        if (Math.random() > 0.7) {
          gsap.to(particle, {
            scale: 2,
            opacity: 0.2, // Reduced from 1 to 0.2
            duration: 0.3,
            repeat: -1,
            repeatDelay: 3 + Math.random() * 4,
            ease: "back.out(2)",
            delay: 2 + Math.random() * 3
          })
        }
      }
    }

    const createOrbitalParticles = () => {
      const particleCount = 12
      const radius = 80
      
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div')
        const angle = (i / particleCount) * Math.PI * 2
        
        particle.style.cssText = `
          position: absolute;
          width: 6px;
          height: 6px;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, rgba(212, 184, 96, 0.7) 100%);
          border-radius: 50%;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          box-shadow: 0 0 10px rgba(212, 184, 96, 0.8);
        `
        particlesRef.current!.appendChild(particle)
        
        // Orbital motion
        gsap.fromTo(particle,
          {
            scale: 0,
            opacity: 0
          },
          {
            scale: 1,
            opacity: 1,
            duration: 0.8,
            ease: "back.out(1.5)",
            delay: i * 0.08
          }
        )
        
        // Continuous orbital rotation
        gsap.to(particle, {
          rotation: 360,
          duration: 4,
          repeat: -1,
          ease: "none",
          delay: 0.8 + i * 0.08
        })
        
        // Position in circle
        gsap.set(particle, {
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius
        })
      }
    }

    const createCrystalParticles = () => {
      const crystalCount = 16
      
      for (let i = 0; i < crystalCount; i++) {
        const crystal = document.createElement('div')
        crystal.style.cssText = `
          position: absolute;
          width: 0;
          height: 0;
          border-left: 4px solid transparent;
          border-right: 4px solid transparent;
          border-bottom: 12px solid rgba(212, 184, 96, 0.7);
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%) rotate(${Math.random() * 360}deg);
          filter: drop-shadow(0 0 8px rgba(212, 184, 96, 0.6));
        `
        particlesRef.current!.appendChild(crystal)
        
        // Crystal formation
        gsap.fromTo(crystal,
          {
            scale: 0,
            opacity: 0,
            rotation: 0
          },
          {
            scale: 1,
            opacity: 1,
            rotation: Math.random() * 180 - 90,
            duration: 1.2,
            ease: "back.out(1.3)",
            delay: i * 0.06
          }
        )
        
        // Sparkling effect
        gsap.to(crystal, {
          opacity: 0.3,
          duration: 0.4,
          repeat: 5,
          yoyo: true,
          ease: "power2.inOut",
          delay: 1.2 + i * 0.1
        })
        
        // Gentle floating
        gsap.to(crystal, {
          y: -20,
          duration: 3,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 2 + i * 0.1
        })
      }
    }

    const createAuroraParticles = () => {
      const waveCount = 8
      
      for (let i = 0; i < waveCount; i++) {
        const wave = document.createElement('div')
        wave.style.cssText = `
          position: absolute;
          width: 200px;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(122, 92, 104, 0.6), rgba(212, 184, 96, 0.8), rgba(122, 92, 104, 0.6), transparent);
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          filter: blur(2px);
        `
        particlesRef.current!.appendChild(wave)
        
        // Aurora wave motion
        gsap.fromTo(wave,
          {
            scaleX: 0,
            opacity: 0,
            rotation: i * 45
          },
          {
            scaleX: 1,
            opacity: 0.8,
            duration: 1.5,
            ease: "power2.out",
            delay: i * 0.15
          }
        )
        
        // Wave animation
        gsap.to(wave, {
          rotation: i * 45 + 30,
          scaleX: 1.2,
          opacity: 0.4,
          duration: 4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: 1.5 + i * 0.15
        })
      }
    }

    // Elegant modal entrance animations
    const createElegantEntrance = () => {
      const startTime = 0.3
      
      switch (animationType) {
        case 'bloom':
          timeline
            .set(modalRef.current, {
              scale: 0,
              opacity: 0,
              transformOrigin: "center center",
              x: buttonPos.x,
              y: buttonPos.y
            }, startTime)
            .to(modalRef.current, {
              scale: 0.3,
              opacity: 0.3,
              duration: 0.8,
              ease: "power2.out"
            }, startTime + 0.1)
            .to(modalRef.current, {
              scale: 0.8,
              opacity: 0.7,
              x: 0,
              y: 0,
              duration: 1.2,
              ease: "power2.inOut"
            }, startTime + 0.9)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              duration: 0.6,
              ease: "power2.out"
            }, startTime + 2.1)
          break
          
        case 'ripple':
          timeline
            .set(modalRef.current, {
              scale: 0.8,
              opacity: 0.05,
              transformOrigin: "center center"
            }, startTime)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              duration: 1.5,
              ease: "power2.out"
            }, startTime + 0.2)
          break
          
        case 'orbital':
          timeline
            .set(modalRef.current, {
              scale: 0,
              opacity: 0,
              rotation: 0,
              transformOrigin: "center center"
            }, startTime)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              rotation: 360,
              duration: 1.8,
              ease: "power2.inOut"
            }, startTime + 0.1)
          break
          
        case 'crystal':
          timeline
            .set(modalRef.current, {
              scale: 0,
              opacity: 0,
              transformOrigin: "center center",
              filter: "blur(10px)"
            }, startTime)
            .to(modalRef.current, {
              scale: 0.5,
              opacity: 0.5,
              filter: "blur(5px)",
              duration: 0.8,
              ease: "power2.out"
            }, startTime + 0.1)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              filter: "blur(0px)",
              duration: 1.0,
              ease: "back.out(1.1)"
            }, startTime + 0.9)
          break
          
        case 'aurora':
          timeline
            .set(modalRef.current, {
              scale: 0.9,
              opacity: 0,
              transformOrigin: "center center",
              filter: "blur(20px)"
            }, startTime)
            .to(modalRef.current, {
              scale: 1,
              opacity: 0.8,
              filter: "blur(5px)",
              duration: 1.2,
              ease: "power2.out"
            }, startTime + 0.1)
            .to(modalRef.current, {
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.8,
              ease: "power2.out"
            }, startTime + 1.3)
          break
      }
    }

    // Setup base timeline
    timeline
      .set(overlayRef.current, { opacity: 0 })
      .set(contentRef.current, { opacity: 0 })
      .set(titleRef.current, { opacity: 0, y: 20 })
      .set(borderRef.current, { 
        scale: 0.8, 
        opacity: 0,
        strokeDasharray: 1000,
        strokeDashoffset: 1000
      })
      
      .to(overlayRef.current, {
        opacity: 1,
        duration: 0.4,
        ease: "power2.out"
      })
      
      .call(createElegantParticles)
      
      .to(borderRef.current, {
        scale: 1,
        opacity: 1,
        strokeDashoffset: 0,
        duration: 1.5,
        ease: "power2.out"
      }, "-=0.2")
      
      .call(createElegantEntrance)
      
      .to(contentRef.current, {
        opacity: 1,
        duration: 0.8,
        ease: "power2.out"
      }, "-=0.4")
      
      .to(titleRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: "back.out(1.2)"
      }, "-=0.3")

    return () => {
      timeline.kill()
    }
  }, [isOpen, animationType, buttonRef])

  const handleClose = () => {
    const timeline = gsap.timeline()
    
    // Get button position for closing animation
    const getButtonPosition = () => {
      if (!buttonRef?.current) return { x: 0, y: 0 }
      
      const button = buttonRef.current
      const rect = button.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      
      return {
        x: centerX - window.innerWidth / 2,
        y: centerY - window.innerHeight / 2
      }
    }
    
    const buttonPos = getButtonPosition()
    
    // Elegant closing animations
    const createElegantClosing = () => {
      switch (animationType) {
        case 'bloom':
          timeline
            .to(modalRef.current, {
              scale: 0.8,
              opacity: 0.8,
              duration: 0.4,
              ease: "power2.inOut"
            })
            .to(modalRef.current, {
              scale: 0.4,
              opacity: 0.4,
              x: buttonPos?.x || 0,
              y: buttonPos?.y || 0,
              duration: 1.0,
              ease: "power2.inOut"
            })
            .to(modalRef.current, {
              scale: 0,
              opacity: 0,
              duration: 0.6,
              ease: "power2.in"
            })
          break
          
        case 'ripple':
          timeline
            .to(modalRef.current, {
              scale: 1.2,
              opacity: 0,
              duration: 1.2,
              ease: "power2.in"
            })
          break
          
        case 'orbital':
          timeline
            .to(modalRef.current, {
              scale: 0,
              opacity: 0,
              rotation: -360,
              duration: 1.5,
              ease: "power2.in"
            })
          break
          
        case 'crystal':
          timeline
            .to(modalRef.current, {
              scale: 0.5,
              opacity: 0.5,
              filter: "blur(5px)",
              duration: 0.8,
              ease: "power2.in"
            })
            .to(modalRef.current, {
              scale: 0,
              opacity: 0,
              filter: "blur(20px)",
              duration: 1.0,
              ease: "power2.in"
            })
          break
          
        case 'aurora':
          timeline
            .to(modalRef.current, {
              opacity: 0.5,
              filter: "blur(10px)",
              duration: 0.8,
              ease: "power2.in"
            })
            .to(modalRef.current, {
              scale: 0.8,
              opacity: 0,
              filter: "blur(20px)",
              duration: 1.2,
              ease: "power2.in"
            })
          break
      }
    }
    
    createElegantClosing()
    
    timeline.to(overlayRef.current, {
      opacity: 0,
      duration: 0.5,
      ease: "power2.in",
      onComplete: onClose
    }, "-=0.3")
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Elegant overlay */}
      <div 
        ref={overlayRef}
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at center, rgba(26, 15, 2, 0.4) 0%, rgba(21, 12, 42, 0.8) 100%)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)'
        }}
      />
      
      {/* Elegant particles */}
      <div 
        ref={particlesRef}
        className="absolute inset-0 pointer-events-none"
        style={{ 
          zIndex: 30, // Behind modal (z-40) but above overlay (z-20)
        }}
      />
      
      {/* Modal with elegant border */}
      <div 
        ref={modalRef}
        className="relative z-40 w-full max-w-2xl mx-4"
        style={{
          background: 'linear-gradient(135deg, rgba(242, 228, 196, 0.95) 0%, rgba(232, 212, 160, 0.95) 100%)',
          borderRadius: '0px',
          boxShadow: '0 20px 60px rgba(26, 15, 2, 0.3), 0 0 120px rgba(212, 184, 96, 0.1)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          overflow: 'hidden'
        }}
      >
        {/* Animated border */}
        <svg 
          ref={borderRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ zIndex: 10 }}
        >
          <rect
            x="2"
            y="2"
            width="100%"
            height="100%"
            rx="0"
            fill="none"
            stroke="rgba(212, 184, 96, 0.6)"
            strokeWidth="2"
            strokeDasharray="1000"
            strokeDashoffset="1000"
          />
        </svg>
        
        {/* Header */}
        <div className="relative p-8 border-b border-rule/20">
          <div className="flex items-center justify-between">
            <h2 
              ref={titleRef}
              className="text-display text-3xl text-ink"
              style={{
                textShadow: '0 2px 4px rgba(26, 15, 2, 0.1)'
              }}
            >
              ✨ {title} ✨
            </h2>
            
            <button
              onClick={handleClose}
              className="w-10 h-10 flex items-center justify-center text-ink hover:text-pumpkin transition-all duration-300 rounded-full hover:bg-paper/20"
              style={{
                fontSize: '1.5rem',
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>
        </div>
        
        {/* Content - Single Book Page Style */}
        <div 
          ref={contentRef}
          style={{
            background: 'linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d8bc80 100%)',
            minHeight: '500px',
            fontFamily: 'var(--font-serif)',
            position: 'relative',
            borderRadius: '0px',
            border: '1px solid rgba(139, 69, 19, 0.2)',
            boxShadow: 'inset 0 0 30px rgba(26,15,2,0.07), 0 4px 8px rgba(0,0,0,0.2)',
          }}
        >
          {/* Paper texture overlay */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26,15,2,0.04) 30px)',
            borderRadius: '0px',
            pointerEvents: 'none',
          }} />
          
          {/* Corner decorations */}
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
          
          <div style={{ position: 'relative', zIndex: 1, padding: 'clamp(1.5rem, 4vw, 2.5rem)' }}>
            {/* Page header with numbering */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '2rem',
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.6rem',
                color: '#d2691e',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}>
                <span style={{ fontSize: '0.7rem' }}>◆</span>
                <span>CHAPTER 01</span>
                <span style={{ fontSize: '0.7rem' }}>◆</span>
              </div>
              
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.6rem',
                color: '#d2691e',
                fontFamily: 'system-ui, -apple-system, sans-serif',
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}>
                <span style={{ fontSize: '0.7rem' }}>◆</span>
                <span>01 OF 05</span>
                <span style={{ fontSize: '0.7rem' }}>◆</span>
              </div>
            </div>

            {/* Main content layout */}
            <div style={{ display: 'flex', gap: '3rem', alignItems: 'flex-start' }}>
              {/* Left section - Icon and title */}
              <div style={{ flex: '0 0 auto', textAlign: 'center' }}>
                {/* Animation Icon */}
                <div style={{
                  position: 'relative',
                  display: 'inline-block',
                  marginBottom: '2rem',
                }}>
                  <div style={{
                    fontSize: '5rem',
                    filter: 'drop-shadow(0 8px 16px rgba(26,15,2,0.15))',
                    animation: 'moonGlow 3s ease-in-out infinite'
                  }}>
                    {title === 'Bloom' && '🌸'}
                    {title === 'Ripple' && '💧'}
                    {title === 'Orbital' && '🪐'}
                    {title === 'Crystal' && '💎'}
                    {title === 'Aurora' && '🌌'}
                  </div>
                </div>

                {/* Animation title */}
                <h3 style={{
                  fontSize: '1.8rem',
                  color: '#2c1810',
                  letterSpacing: '-0.02em',
                  lineHeight: 1,
                  fontFamily: 'var(--font-display)',
                  marginBottom: '0.5rem',
                  fontWeight: 'normal',
                }}>
                  {title}
                </h3>
                
                {/* Type and role */}
                <p style={{
                  fontSize: '0.6rem',
                  color: '#6b4423',
                  fontFamily: 'var(--font-sans)',
                  letterSpacing: '0.1em',
                }}>
                  Elegant Animation · Modal Design
                </p>
              </div>

              {/* Right section - Case study content */}
              <div style={{ flex: '1', display: 'flex', flexDirection: 'column' }}>
                <p style={{ 
                  marginBottom: '0.75rem', 
                  fontSize: '0.55rem', 
                  color: 'var(--color-ash)', 
                  letterSpacing: '0.2em', 
                  textTransform: 'uppercase',
                  fontFamily: 'var(--font-sans)',
                }}>
                  — Case Study
                </p>

                <h4 style={{
                  fontStyle: 'italic',
                  fontSize: '1.3rem',
                  color: 'var(--color-ink)',
                  lineHeight: 1.3,
                  marginBottom: '1rem',
                  fontFamily: 'var(--font-display)',
                }}>
                  &ldquo;The Art of {title} Animation&rdquo;
                </h4>

                <div style={{ 
                  height: '1px', 
                  background: 'linear-gradient(90deg, var(--color-rule), transparent)', 
                  opacity: 0.55,
                  marginBottom: '1.5rem',
                }} />

                <div style={{ marginBottom: '1.5rem' }}>
                  <p style={{ 
                    marginBottom: '0.5rem', 
                    fontSize: '0.55rem', 
                    color: 'var(--color-pumpkin)', 
                    letterSpacing: '0.2em', 
                    textTransform: 'uppercase',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    The Technique
                  </p>
                  <p style={{ 
                    fontSize: '0.8rem', 
                    color: 'var(--color-charcoal)', 
                    lineHeight: 1.6,
                    fontFamily: 'var(--font-sans)',
                  }}>
                    {title === 'Bloom' && 'A natural, organic animation that mimics the unfolding of flower petals, creating a gentle and graceful entrance effect that brings life to digital interfaces.'}
                    {title === 'Ripple' && 'Clean, minimal animation with subtle particle effects that create a peaceful, water-like expansion from the button origin, embodying simplicity and elegance.'}
                    {title === 'Orbital' && 'Dynamic cosmic animation with rotating particles and spinning motion, creating a sense of celestial movement and energy that captivates the viewer.'}
                    {title === 'Crystal' && 'Elegant crystallization effect with geometric particles that form and sparkle, suggesting precious materialization and refined beauty.'}
                    {title === 'Aurora' && 'Ethereal wave-like animation with flowing bands of color and light, creating an atmospheric, mystical presence that enchants and inspires.'}
                  </p>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <p style={{ 
                    marginBottom: '0.5rem', 
                    fontSize: '0.55rem', 
                    color: 'var(--color-pumpkin)', 
                    letterSpacing: '0.2em', 
                    textTransform: 'uppercase',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    Key Features
                  </p>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {title === 'Bloom' && [
                      '24 flower petals bloom in circular pattern',
                      'Organic growth from button position',
                      'Gentle floating motion after formation'
                    ].map((feature, i) => (
                      <li key={i} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        gap: '0.5rem',
                        fontSize: '0.7rem', 
                        color: 'var(--color-charcoal)', 
                        lineHeight: 1.5,
                        marginBottom: '0.5rem',
                        fontFamily: 'var(--font-sans)',
                      }}>
                        <span style={{ color: 'var(--color-pumpkin)', flexShrink: 0, marginTop: '0.1em' }}>✦</span>
                        {feature}
                      </li>
                    ))}
                    {title === 'Ripple' && [
                      '80 transparent floating particles',
                      '5% opacity modal entrance',
                      'Clean, minimal aesthetic'
                    ].map((feature, i) => (
                      <li key={i} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        gap: '0.5rem',
                        fontSize: '0.7rem', 
                        color: 'var(--color-charcoal)', 
                        lineHeight: 1.5,
                        marginBottom: '0.5rem',
                        fontFamily: 'var(--font-sans)',
                      }}>
                        <span style={{ color: 'var(--color-pumpkin)', flexShrink: 0, marginTop: '0.1em' }}>✦</span>
                        {feature}
                      </li>
                    ))}
                    {title === 'Orbital' && [
                      '12 continuously rotating particles',
                      '360-degree modal rotation',
                      'Cosmic energy theme'
                    ].map((feature, i) => (
                      <li key={i} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        gap: '0.5rem',
                        fontSize: '0.7rem', 
                        color: 'var(--color-charcoal)', 
                        lineHeight: 1.5,
                        marginBottom: '0.5rem',
                        fontFamily: 'var(--font-sans)',
                      }}>
                        <span style={{ color: 'var(--color-pumpkin)', flexShrink: 0, marginTop: '0.1em' }}>✦</span>
                        {feature}
                      </li>
                    ))}
                    {title === 'Crystal' && [
                      '16 geometric crystal particles',
                      'Blur-to-clear materialization',
                      'Sparkling and rotation effects'
                    ].map((feature, i) => (
                      <li key={i} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        gap: '0.5rem',
                        fontSize: '0.7rem', 
                        color: 'var(--color-charcoal)', 
                        lineHeight: 1.5,
                        marginBottom: '0.5rem',
                        fontFamily: 'var(--font-sans)',
                      }}>
                        <span style={{ color: 'var(--color-pumpkin)', flexShrink: 0, marginTop: '0.1em' }}>✦</span>
                        {feature}
                      </li>
                    ))}
                    {title === 'Aurora' && [
                      '8 flowing wave bands',
                      'Gradient color transitions',
                      'Atmospheric lighting effects'
                    ].map((feature, i) => (
                      <li key={i} style={{ 
                        display: 'flex', 
                        alignItems: 'flex-start', 
                        gap: '0.5rem',
                        fontSize: '0.7rem', 
                        color: 'var(--color-charcoal)', 
                        lineHeight: 1.5,
                        marginBottom: '0.5rem',
                        fontFamily: 'var(--font-sans)',
                      }}>
                        <span style={{ color: 'var(--color-pumpkin)', flexShrink: 0, marginTop: '0.1em' }}>✦</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <span style={{ 
                    fontSize: '0.5rem', 
                    color: 'var(--color-ash)', 
                    border: '1px solid var(--color-rule)', 
                    padding: '0.2rem 0.5rem',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    GSAP
                  </span>
                  <span style={{ 
                    fontSize: '0.5rem', 
                    color: 'var(--color-ash)', 
                    border: '1px solid var(--color-rule)', 
                    padding: '0.2rem 0.5rem',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    React
                  </span>
                  <span style={{ 
                    fontSize: '0.5rem', 
                    color: 'var(--color-ash)', 
                    border: '1px solid var(--color-rule)', 
                    padding: '0.2rem 0.5rem',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    Animation
                  </span>
                  <span style={{ 
                    fontSize: '0.5rem', 
                    color: 'var(--color-ash)', 
                    border: '1px solid var(--color-rule)', 
                    padding: '0.2rem 0.5rem',
                    fontFamily: 'var(--font-sans)',
                  }}>
                    Modal Design
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Subtle glow effect */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at center, transparent 0%, rgba(212, 184, 96, 0.05) 50%, transparent 100%)',
            animation: 'moonGlow 4s ease-in-out infinite'
          }}
        />
      </div>
    </div>
  )
}
