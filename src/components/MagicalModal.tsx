'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'

export type AnimationType = 'portal' | 'sparkles' | 'smoke' | 'cosmic' | 'nature'

interface MagicalModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  animationType?: AnimationType
  buttonRef?: React.RefObject<HTMLButtonElement>
}

export function MagicalModal({ isOpen, onClose, title, children, animationType = 'portal', buttonRef }: MagicalModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const particlesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const timeline = gsap.timeline()
    
    // Get button position for animation origin
    const getButtonPosition = () => {
      if (!buttonRef?.current) return { x: '50%', y: '50%' }
      
      const button = buttonRef.current
      const rect = button.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      
      return {
        x: `${centerX}px`,
        y: `${centerY}px`
      }
    }
    
    const buttonPos = getButtonPosition()
    
    // Different particle effects for each animation type
    const createParticles = () => {
      if (!particlesRef.current) return
      
      particlesRef.current.innerHTML = ''
      
      switch (animationType) {
        case 'sparkles':
          createSparkleParticles()
          break
        case 'smoke':
          createSmokeParticles()
          break
        case 'cosmic':
          createCosmicParticles()
          break
        case 'nature':
          createNatureParticles()
          break
        default:
          createPortalParticles()
      }
    }

    const createPortalParticles = () => {
      const particleCount = 20
      
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div')
        particle.className = 'magical-particle'
        particle.style.cssText = `
          position: absolute;
          width: 4px;
          height: 4px;
          background: radial-gradient(circle, rgba(212, 184, 96, 0.9) 0%, rgba(196, 82, 10, 0.6) 100%);
          border-radius: 50%;
          pointer-events: none;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
        `
        particlesRef.current!.appendChild(particle)
        
        // Spiral pattern
        gsap.fromTo(particle, 
          {
            scale: 0,
            opacity: 0,
            rotation: 0
          },
          {
            scale: 1,
            opacity: 1,
            rotation: 360,
            duration: 1.5,
            ease: "power2.out",
            delay: i * 0.05
          }
        )
        
        gsap.to(particle, {
          x: (Math.random() - 0.5) * 200,
          y: (Math.random() - 0.5) * 200,
          opacity: 0,
          duration: 2,
          delay: 0.5 + i * 0.05,
          ease: "power1.out"
        })
      }
    }

    const createSparkleParticles = () => {
      const particleCount = 30
      
      for (let i = 0; i < particleCount; i++) {
        const sparkle = document.createElement('div')
        sparkle.className = 'sparkle-particle'
        sparkle.style.cssText = `
          position: absolute;
          width: ${Math.random() * 6 + 2}px;
          height: ${Math.random() * 6 + 2}px;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, rgba(212, 184, 96, 0.8) 50%, transparent 70%);
          border-radius: 50%;
          pointer-events: none;
          left: ${Math.random() * 100}%;
          top: ${Math.random() * 100}%;
          clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
        `
        particlesRef.current!.appendChild(sparkle)
        
        // Sparkle burst effect
        gsap.fromTo(sparkle,
          {
            scale: 0,
            opacity: 0,
            rotation: 0
          },
          {
            scale: 1,
            opacity: 1,
            rotation: 180,
            duration: 0.8,
            ease: "back.out(1.7)",
            delay: Math.random() * 0.6
          }
        )
        
        // Twinkling and floating
        gsap.to(sparkle, {
          y: -20,
          opacity: 0,
          rotation: 360,
          duration: 2,
          delay: 0.8 + Math.random() * 0.4,
          ease: "power1.out"
        })
        
        // Continuous twinkle
        gsap.to(sparkle, {
          opacity: 0.3,
          scale: 0.8,
          duration: 0.3,
          repeat: 3,
          yoyo: true,
          ease: "power2.inOut",
          delay: 0.5 + Math.random() * 0.3
        })
      }
    }

    const createSmokeParticles = () => {
      const particleCount = 35 // Even more particles
      
      for (let i = 0; i < particleCount; i++) {
        const smoke = document.createElement('div')
        smoke.className = 'smoke-particle'
        const size = Math.random() * 120 + 60 // Huge particles
        smoke.style.cssText = `
          position: absolute;
          width: ${size}px;
          height: ${size}px;
          background: radial-gradient(circle, rgba(122, 92, 104, 0.6) 0%, rgba(168, 140, 104, 0.3) 30%, transparent 70%);
          border-radius: 50%;
          filter: blur(${Math.random() * 12 + 8}px);
          pointer-events: none;
          left: ${buttonPos.x};
          top: ${buttonPos.y};
          transform: translate(-50%, -50%);
        `
        particlesRef.current!.appendChild(smoke)
        
        // Very dramatic smoke eruption from button
        gsap.fromTo(smoke,
          {
            scale: 0,
            opacity: 0,
            y: 0,
            x: 0
          },
          {
            scale: 1.5,
            opacity: 1,
            y: -50,
            duration: 2,
            ease: "power2.out",
            delay: i * 0.1
          }
        )
        
        // Massive dispersal
        gsap.to(smoke, {
          y: -400,
          x: (Math.random() - 0.5) * 300,
          scale: 4,
          opacity: 0,
          duration: 5,
          delay: 1.5 + i * 0.1,
          ease: "power1.out"
        })
        
        // Heavy swaying
        gsap.to(smoke, {
          x: "+=100",
          duration: 4,
          repeat: 4,
          yoyo: true,
          ease: "sine.inOut",
          delay: 2 + i * 0.15
        })
      }
    }

    const createCosmicParticles = () => {
      const particleCount = 25
      
      for (let i = 0; i < particleCount; i++) {
        const star = document.createElement('div')
        star.className = 'cosmic-particle'
        const size = Math.random() * 3 + 1
        star.style.cssText = `
          position: absolute;
          width: ${size}px;
          height: ${size}px;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.9) 0%, rgba(212, 184, 96, 0.7) 50%, rgba(61, 29, 92, 0.5) 100%);
          border-radius: 50%;
          box-shadow: 0 0 ${size * 3}px rgba(212, 184, 96, 0.6);
          pointer-events: none;
          left: ${Math.random() * 100}%;
          top: ${Math.random() * 100}%;
        `
        particlesRef.current!.appendChild(star)
        
        // Star burst
        gsap.fromTo(star,
          {
            scale: 0,
            opacity: 0
          },
          {
            scale: 1,
            opacity: 1,
            duration: 0.6,
            ease: "back.out(1.2)",
            delay: Math.random() * 0.8
          }
        )
        
        // Pulsing glow
        gsap.to(star, {
          scale: 1.5,
          opacity: 0.4,
          duration: 1.5,
          repeat: 2,
          yoyo: true,
          ease: "power2.inOut",
          delay: 0.5 + Math.random() * 0.5
        })
        
        // Shooting star effect for some particles
        if (Math.random() > 0.7) {
          gsap.to(star, {
            x: (Math.random() - 0.5) * 300,
            y: (Math.random() - 0.5) * 300,
            opacity: 0,
            duration: 2,
            delay: 1 + Math.random() * 0.5,
            ease: "power2.in"
          })
        }
      }
    }

    const createNatureParticles = () => {
      const particleCount = 20
      const leaves = ['🍃', '🌿', '🍂', '✨', '🌟']
      
      for (let i = 0; i < particleCount; i++) {
        const leaf = document.createElement('div')
        leaf.className = 'nature-particle'
        leaf.textContent = leaves[Math.floor(Math.random() * leaves.length)]
        leaf.style.cssText = `
          position: absolute;
          font-size: ${Math.random() * 16 + 12}px;
          pointer-events: none;
          left: ${Math.random() * 100}%;
          top: -10%;
          transform: rotate(${Math.random() * 360}deg);
        `
        particlesRef.current!.appendChild(leaf)
        
        // Falling leaf animation
        gsap.fromTo(leaf,
          {
            y: -50,
            opacity: 0,
            rotation: 0
          },
          {
            y: 0,
            opacity: 1,
            rotation: Math.random() * 90 - 45,
            duration: 1.5,
            ease: "power2.out",
            delay: Math.random() * 0.8
          }
        )
        
        // Gentle floating down
        gsap.to(leaf, {
          y: 150,
          x: (Math.random() - 0.5) * 100,
          rotation: Math.random() * 180 - 90,
          opacity: 0,
          duration: 3,
          delay: 1 + Math.random() * 0.5,
          ease: "power1.out"
        })
        
        // Swaying motion
        gsap.to(leaf, {
          x: "+=30",
          duration: 2,
          repeat: 2,
          yoyo: true,
          ease: "sine.inOut",
          delay: 1.2 + Math.random() * 0.3
        })
      }
    }

    // Unique entrance animations based on type
    const createEntranceAnimation = () => {
      // Add modal entrance animations at the right time
      const startTime = 0.5 // Start after overlay and particles begin
      
      switch (animationType) {
        case 'sparkles':
          // Smooth sparkle entrance from button
          timeline
            .set(modalRef.current, { 
              scale: 0, 
              opacity: 0,
              transformOrigin: "center center",
              x: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().left + buttonRef.current.getBoundingClientRect().width / 2 - window.innerWidth / 2 : 0,
              y: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().top + buttonRef.current.getBoundingClientRect().height / 2 - window.innerHeight / 2 : 0
            }, startTime)
            .to(modalRef.current, {
              scale: 0.3,
              opacity: 0.1,
              duration: 0.8,
              ease: "power2.out"
            }, startTime + 0.1)
            .to(modalRef.current, {
              scale: 0.7,
              opacity: 0.4,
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
          
        case 'smoke':
          // Smoke grows naturally from button location
          timeline
            .set(modalRef.current, { 
              scale: 0.1,
              opacity: 0,
              transformOrigin: "center center",
              filter: "blur(40px)",
              x: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().left + buttonRef.current.getBoundingClientRect().width / 2 - window.innerWidth / 2 : 0,
              y: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().top + buttonRef.current.getBoundingClientRect().height / 2 - window.innerHeight / 2 : 200
            }, startTime)
            .to(modalRef.current, {
              scale: 0.3,
              opacity: 0.2,
              filter: "blur(30px)",
              duration: 1.0,
              ease: "power2.out"
            }, startTime + 0.1)
            .to(modalRef.current, {
              scale: 0.6,
              opacity: 0.5,
              filter: "blur(20px)",
              duration: 1.2,
              ease: "power2.out"
            }, startTime + 1.1)
            .to(modalRef.current, {
              scale: 0.9,
              opacity: 0.8,
              filter: "blur(8px)",
              duration: 1.0,
              ease: "back.out(1.1)"
            }, startTime + 2.3)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              filter: "blur(0px)",
              x: 0,
              y: 0,
              duration: 0.8,
              ease: "power2.out"
            }, startTime + 3.3)
          break
          
        case 'cosmic':
          // Cosmic implosion/explosion
          timeline
            .set(modalRef.current, { 
              scale: 3,
              opacity: 0,
              rotation: 180,
              transformOrigin: "center center"
            }, startTime)
            .to(modalRef.current, {
              scale: 0.8,
              opacity: 0.3,
              rotation: 90,
              duration: 0.8,
              ease: "power4.in"
            }, startTime + 0.1)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              rotation: 0,
              duration: 0.6,
              ease: "back.out(1.7)"
            }, startTime + 0.9)
          break
          
        case 'nature':
          // Nature grows from seed
          timeline
            .set(modalRef.current, { 
              scale: 0,
              opacity: 0,
              transformOrigin: "bottom center",
              borderRadius: "50%"
            }, startTime)
            .to(modalRef.current, {
              scale: 0.3,
              opacity: 0.5,
              borderRadius: "25%",
              duration: 0.6,
              ease: "power2.out"
            }, startTime + 0.1)
            .to(modalRef.current, {
              scale: 1,
              opacity: 1,
              borderRadius: "12px",
              duration: 1.0,
              ease: "back.out(1.2)"
            }, startTime + 0.7)
          break
          
        default:
          // Original portal spin
          timeline
            .set(modalRef.current, { 
              scale: 0.3, 
              rotation: 180, 
              opacity: 0,
              transformOrigin: "center center"
            }, startTime)
            .to(modalRef.current, {
              scale: 1,
              rotation: 0,
              opacity: 1,
              duration: 1.2,
              ease: "back.out(1.7)"
            }, startTime + 0.1)
      }
    }

    // Base animation setup
    timeline
      .set(overlayRef.current, { opacity: 0 })
      .set(contentRef.current, { opacity: 0 })
      .set(titleRef.current, { opacity: 0, y: 20 })
      
      // Overlay fade in
      .to(overlayRef.current, {
        opacity: 1,
        duration: 0.3,
        ease: "power2.out"
      })
      
      // Particle effects
      .call(createParticles)
      
      // Content reveal
      .to(contentRef.current, {
        opacity: 1,
        duration: 0.6,
        ease: "power2.out"
      }, "-=0.4")
      
      // Title animation
      .to(titleRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: "back.out(1.2)"
      }, "-=0.3")

    // Add unique modal entrance animation based on type
    createEntranceAnimation()

    return () => {
      timeline.kill()
    }
  }, [isOpen, animationType])

  const handleClose = () => {
    const timeline = gsap.timeline()
    
    // Create closing particles
    timeline
      .call(() => {
        if (!particlesRef.current) return
        particlesRef.current.innerHTML = ''
        const particleCount = 15
        
        for (let i = 0; i < particleCount; i++) {
          const particle = document.createElement('div')
          particle.className = 'magical-particle'
          particle.style.cssText = `
            position: absolute;
            width: 3px;
            height: 3px;
            background: radial-gradient(circle, rgba(196, 82, 10, 0.8) 0%, rgba(212, 184, 96, 0.4) 100%);
            border-radius: 50%;
            pointer-events: none;
            left: 50%;
            top: 50%;
            transform: translate(-50%, -50%);
          `
          particlesRef.current.appendChild(particle)
          
          gsap.to(particle, {
            x: (Math.random() - 0.5) * 300,
            y: (Math.random() - 0.5) * 300,
            scale: 0,
            opacity: 0,
            duration: 1.5,
            delay: i * 0.03,
            ease: "power2.in"
          })
        }
      })
    
    // Unique closing animations based on type
    const createClosingAnimation = () => {
      switch (animationType) {
        case 'sparkles':
          // Smooth sparkle closing returning to button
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
              x: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().left + buttonRef.current.getBoundingClientRect().width / 2 - window.innerWidth / 2 : 0,
              y: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().top + buttonRef.current.getBoundingClientRect().height / 2 - window.innerHeight / 2 : 0,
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
          
        case 'smoke':
          // Smoke returns to button and dissipates
          timeline
            .to(modalRef.current, {
              scale: 0.9,
              opacity: 0.8,
              filter: "blur(5px)",
              duration: 0.6,
              ease: "power2.out"
            })
            .to(modalRef.current, {
              scale: 0.6,
              opacity: 0.5,
              filter: "blur(15px)",
              duration: 1.0,
              ease: "power2.in"
            })
            .to(modalRef.current, {
              scale: 0.3,
              opacity: 0.3,
              filter: "blur(25px)",
              x: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().left + buttonRef.current.getBoundingClientRect().width / 2 - window.innerWidth / 2 : 0,
              y: buttonRef?.current ? 
                buttonRef.current.getBoundingClientRect().top + buttonRef.current.getBoundingClientRect().height / 2 - window.innerHeight / 2 : 200,
              duration: 1.2,
              ease: "power2.in"
            })
            .to(modalRef.current, {
              scale: 0.1,
              opacity: 0,
              filter: "blur(40px)",
              duration: 1.4,
              ease: "power2.in"
            })
          break
          
        case 'cosmic':
          // Cosmic explosion and implosion
          timeline
            .to(modalRef.current, {
              scale: 1.5,
              opacity: 0.5,
              rotation: 90,
              duration: 0.4,
              ease: "power2.out"
            })
            .to(modalRef.current, {
              scale: 0,
              opacity: 0,
              rotation: 180,
              duration: 0.6,
              ease: "power4.in"
            })
          break
          
        case 'nature':
          // Nature withers and shrinks
          timeline
            .to(modalRef.current, {
              scale: 0.8,
              opacity: 0.7,
              borderRadius: "25%",
              duration: 0.5,
              ease: "power2.out"
            })
            .to(modalRef.current, {
              scale: 0,
              opacity: 0,
              borderRadius: "50%",
              duration: 0.8,
              ease: "back.in(1.2)",
              transformOrigin: "bottom center"
            })
          break
          
        default:
          // Original portal spin out
          timeline
            .to(modalRef.current, {
              scale: 0.2,
              rotation: -180,
              opacity: 0,
              duration: 0.8,
              ease: "back.in(1.7)"
            })
      }
    }
    
    // Execute closing sequence
    createClosingAnimation()
    
    // Overlay fades out
    timeline.to(overlayRef.current, {
      opacity: 0,
      duration: 0.4,
      ease: "power2.in",
      onComplete: onClose
    }, "-=0.3")
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center">
      {/* Magical overlay */}
      <div 
        ref={overlayRef}
        className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-midnight/30 to-purple-900/20 backdrop-blur-sm"
        style={{
          zIndex: 1,
          background: 'radial-gradient(circle at center, rgba(61, 29, 92, 0.3) 0%, rgba(21, 12, 42, 0.6) 100%)'
        }}
      />
      
      {/* Magical particles container */}
      <div 
        ref={particlesRef}
        className="absolute inset-0 pointer-events-none"
        style={{ zIndex: 60 }}
      />
      
      {/* Modal content */}
      <div 
        ref={modalRef}
        className="relative z-[10001] w-full max-w-2xl mx-4"
        style={{
          background: 'linear-gradient(135deg, rgba(242, 228, 196, 0.95) 0%, rgba(232, 212, 160, 0.95) 100%)',
          border: '2px solid var(--color-rule)',
          borderRadius: '12px',
          boxShadow: '0 25px 50px rgba(26, 15, 2, 0.3), 0 0 100px rgba(212, 184, 96, 0.2), inset 0 0 60px rgba(196, 82, 10, 0.1)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)'
        }}
      >
        {/* Decorative corners */}
        <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-pumpkin opacity-60" />
        <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-pumpkin opacity-60" />
        <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-pumpkin opacity-60" />
        <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-pumpkin opacity-60" />
        
        {/* Header */}
        <div className="relative p-6 border-b border-rule/30">
          <div className="flex items-center justify-between">
            <h2 
              ref={titleRef}
              className="text-display text-2xl text-ink"
              style={{
                textShadow: '0 2px 4px rgba(26, 15, 2, 0.1)'
              }}
            >
              ✦ {title} ✦
            </h2>
            
            <button
              onClick={handleClose}
              className="w-8 h-8 flex items-center justify-center text-ink hover:text-pumpkin transition-colors duration-300"
              style={{
                fontSize: '1.5rem',
                lineHeight: 1
              }}
            >
              ×
            </button>
          </div>
        </div>
        
        {/* Content */}
        <div 
          ref={contentRef}
          className="p-6"
        >
          {children}
        </div>
        
        {/* Magical glow effect */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(circle at center, transparent 0%, rgba(212, 184, 96, 0.1) 50%, transparent 100%)',
            animation: 'moonGlow 3s ease-in-out infinite'
          }}
        />
      </div>
    </div>
  )
}
