'use client'

import { useState, useRef } from 'react'
import { ElegantModal } from './ElegantModal'
import type { ElegantAnimationType } from './ElegantModal'

export function ElegantModalTest() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedAnimation, setSelectedAnimation] = useState<ElegantAnimationType>('bloom')
  const buttonRef = useRef<HTMLButtonElement>(null)

  const animations = {
    bloom: {
      title: "Bloom",
      content: "Like a flower unfolding in spring, this animation blossoms forth with organic grace and natural beauty.",
      icon: "🌸",
      description: "Floral bloom with petal particles"
    },
    ripple: {
      title: "Ripple",
      content: "Gentle waves expand outward like water touched by a stone, creating peaceful concentric circles.",
      icon: "💧",
      description: "Expanding ripple effects"
    },
    orbital: {
      title: "Orbital",
      content: "Celestial bodies dance in cosmic harmony, orbiting in perfect synchronicity with the universe.",
      icon: "🪐",
      description: "Rotating orbital particles"
    },
    crystal: {
      title: "Crystal",
      content: "Precious gemstones materialize from pure energy, refracting light into brilliant prisms.",
      icon: "💎",
      description: "Forming crystal particles"
    },
    aurora: {
      title: "Aurora",
      content: "Northern lights dance across the sky in ethereal waves of cosmic color and light.",
      icon: "🌌",
      description: "Flowing aurora waves"
    }
  }

  const currentAnimation = animations[selectedAnimation]

  return (
    <section style={{ 
      backgroundColor: 'var(--color-midnight)',
      paddingTop: '6rem',
      paddingBottom: '6rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Elegant background effects */}
      <div 
        className="absolute inset-0 opacity-30"
        style={{
          background: 'radial-gradient(circle at 30% 40%, rgba(212, 184, 96, 0.2) 0%, transparent 50%), radial-gradient(circle at 70% 60%, rgba(122, 92, 104, 0.2) 0%, transparent 50%)'
        }}
      />
      
      <div className="container relative">
        {/* Header */}
        <div className="text-center mb-16">
          <p className="text-caption mb-8 tracking-widest uppercase text-moon">
            ✦ Elegant Animations ✦
          </p>
          <h2 className="text-display" style={{ 
            fontSize: "clamp(3rem,7vw,5rem)", 
            color: "var(--color-paper)", 
            lineHeight: 1,
            textShadow: '0 4px 12px rgba(212, 184, 96, 0.3)'
          }}>
            Experience the art of
            <span className="block text-moon" style={{ fontSize: '0.7em', marginTop: '0.2em' }}>
              elegant modal design
            </span>
          </h2>
          <p className="text-body mt-6 text-mist max-w-3xl mx-auto" style={{ fontSize: '1.1rem' }}>
            Each animation is carefully crafted with sophisticated motion design principles, 
            creating smooth, magical transitions that delight the senses and elevate the user experience.
          </p>
        </div>

        {/* Animation selection */}
        <div className="flex justify-center gap-6 mb-12 flex-wrap">
          {Object.entries(animations).map(([key, animation]) => (
            <button
              key={key}
              onClick={() => setSelectedAnimation(key as ElegantAnimationType)}
              className={`px-8 py-4 rounded-xl border-2 transition-all duration-500 ${
                selectedAnimation === key 
                  ? 'border-moon bg-moon text-midnight shadow-lg shadow-moon/30' 
                  : 'border-rule text-mist hover:border-moon hover:text-moon hover:bg-moon/10'
              }`}
              style={{
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                fontSize: '0.9rem',
                fontWeight: '500',
                backdropFilter: 'blur(10px)'
              }}
            >
              <span className="mr-2 text-xl">{animation.icon}</span>
              {animation.title}
            </button>
          ))}
        </div>

        {/* Main elegant button */}
        <div className="text-center">
          <button
            ref={buttonRef}
            onClick={() => setIsModalOpen(true)}
            className="btn btn-secondary btn-large btn-arrow"
          >
            <span className="relative flex items-center gap-3">
              <span style={{ fontSize: '1.2rem' }}>{currentAnimation.icon}</span>
              {currentAnimation.title}
              <span className="animate-pulse">✨</span>
            </span>
          </button>
        </div>

        {/* Instructions */}
        <div className="mt-16 text-center">
          <div className="inline-block" style={{
            background: 'rgba(242, 228, 196, 0.1)',
            border: '1px solid var(--color-rule)',
            borderRadius: '12px',
            padding: '2rem 3rem',
            backdropFilter: 'blur(10px)'
          }}>
            <p className="text-body text-mist mb-4" style={{ fontStyle: 'italic' }}>
              Click the spell button above to witness elegant modal animations.
            </p>
            <p className="text-small text-moon" style={{ fontStyle: 'italic' }}>
              {currentAnimation.description}
            </p>
          </div>
        </div>
      </div>

      {/* The elegant modal */}
      <ElegantModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentAnimation.title}
        animationType={selectedAnimation}
        buttonRef={buttonRef}
      >
        <div className="text-center space-y-8">
          <div 
            className="text-8xl mb-6"
            style={{
              filter: 'drop-shadow(0 0 30px rgba(212, 184, 96, 0.8))',
              animation: 'moonGlow 3s ease-in-out infinite'
            }}
          >
            {currentAnimation.icon}
          </div>
          
          <p className="text-body text-lg text-charcoal leading-relaxed" style={{ fontSize: '1.2rem', lineHeight: 1.8 }}>
            {currentAnimation.content}
          </p>
          
          <div className="pt-8 border-t border-rule/30">
            <p className="text-small text-ash mb-6" style={{ fontStyle: 'italic' }}>
              The elegant spell has been cast with grace and precision.
            </p>
            
            <div className="flex justify-center gap-6">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-8 py-3 bg-paper text-ink border-2 border-rule hover:border-pumpkin hover:text-pumpkin transition-all duration-300 rounded-lg"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontSize: '0.9rem',
                  fontWeight: '500'
                }}
              >
                Close Gracefully
              </button>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setTimeout(() => setIsModalOpen(true), 400)
                }}
                className="px-8 py-3 bg-moon text-midnight border-2 border-moon hover:bg-paper hover:text-moon transition-all duration-300 rounded-lg"
                style={{
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  fontSize: '0.9rem',
                  fontWeight: '500'
                }}
              >
                Cast Again ✨
              </button>
            </div>
          </div>
        </div>
      </ElegantModal>
    </section>
  )
}
