'use client'

import { useState, useRef } from 'react'
import { MagicalModal } from './MagicalModal'
import type { AnimationType } from './MagicalModal'

export function MagicalModalTest() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedAnimation, setSelectedAnimation] = useState<AnimationType>('portal')
  const buttonRef = useRef<HTMLButtonElement>(null)

  const animations = {
    portal: {
      title: "Portal Magic",
      content: "Ancient magic flows through these words, revealing secrets long forgotten by time.",
      icon: "🌀",
      description: "Spinning portal with spiral particles"
    },
    sparkles: {
      title: "Sparkle Charm",
      content: "Brilliant light bursts forth in a dazzling display of magical energy.",
      icon: "✨",
      description: "Twinkling star-shaped sparkles that float upward"
    },
    smoke: {
      title: "Mystic Smoke",
      content: "Ethereal vapors rise from the depths, carrying whispers of ancient wisdom.",
      icon: "�",
      description: "Swirling smoke particles that rise and disperse"
    },
    cosmic: {
      title: "Cosmic Power",
      content: "Stellar energies converge, creating a nexus of universal forces.",
      icon: "🌟",
      description: "Pulsing stars with shooting star effects"
    },
    nature: {
      title: "Nature's Blessing",
      content: "The forest spirits gather, bringing harmony and natural magic.",
      icon: "🍃",
      description: "Falling leaves and nature particles with gentle swaying"
    }
  }

  const currentAnimation = animations[selectedAnimation]

  return (
    <section style={{ 
      backgroundColor: 'var(--color-paper-aged)',
      paddingTop: '4rem',
      paddingBottom: '4rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Magical background effects */}
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          background: 'radial-gradient(circle at 20% 50%, rgba(61, 29, 92, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 50%, rgba(196, 82, 10, 0.2) 0%, transparent 50%)'
        }}
      />
      
      <div className="container relative">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="text-caption mb-6 tracking-widest uppercase text-purple">
            ✦ Magical Experiments ✦
          </p>
          <h2 className="text-display" style={{ 
            fontSize: "clamp(2.8rem,6vw,4.8rem)", 
            color: "var(--color-ink)", 
            lineHeight: 1,
            textShadow: '0 4px 8px rgba(26, 15, 2, 0.1)'
          }}>
            Cast a spell to open the portal.
          </h2>
          <p className="text-body mt-4 text-charcoal max-w-2xl mx-auto">
            Experience the magic of animated modals that feel like ancient spells being cast.
            Each animation sequence is carefully crafted to evoke a sense of wonder and enchantment.
          </p>
        </div>

        {/* Spell selection */}
        <div className="flex justify-center gap-4 mb-8 flex-wrap">
          {Object.entries(animations).map(([key, animation]) => (
            <button
              key={key}
              onClick={() => setSelectedAnimation(key as AnimationType)}
              className={`px-6 py-3 rounded-lg border-2 transition-all duration-300 ${
                selectedAnimation === key 
                  ? 'border-pumpkin bg-pumpkin text-paper' 
                  : 'border-rule text-charcoal hover:border-pumpkin hover:text-pumpkin'
              }`}
              style={{
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                fontSize: '0.875rem',
                fontWeight: '500'
              }}
            >
              {animation.icon} {key.charAt(0).toUpperCase() + key.slice(1)}
            </button>
          ))}
        </div>

        {/* Main spell button */}
        <div className="text-center">
          <button
            ref={buttonRef}
            onClick={() => setIsModalOpen(true)}
            className="btn btn-primary btn-large relative group"
            style={{
              fontSize: '1.125rem',
              padding: '1.5rem 3rem',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, var(--color-ink) 0%, var(--color-charcoal) 100%)',
              boxShadow: '0 8px 32px rgba(26, 15, 2, 0.3)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Magical glow effect on hover */}
            <div 
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: 'radial-gradient(circle at center, rgba(212, 184, 96, 0.3) 0%, transparent 70%)',
                animation: 'moonGlow 2s ease-in-out infinite'
              }}
            />
            
            <span className="relative flex items-center gap-3">
              <span style={{ fontSize: '1.5rem' }}>{currentAnimation.icon}</span>
              Cast {currentAnimation.title}
              <span className="animate-pulse">✨</span>
            </span>
          </button>
        </div>

        {/* Instructions */}
        <div className="mt-8 text-center">
          <div className="inline-block content-block max-w-lg">
            <p className="text-small text-ash mb-3" style={{ fontStyle: 'italic' }}>
              Click the spell button above to witness the magical portal opening. 
              Watch as particles spiral and the modal materializes from the ether.
            </p>
            <p className="text-small text-purple" style={{ fontStyle: 'italic' }}>
              {currentAnimation.description}
            </p>
          </div>
        </div>
      </div>

      {/* The magical modal */}
      <MagicalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={currentAnimation.title}
        animationType={selectedAnimation}
        buttonRef={buttonRef}
      >
        <div className="text-center space-y-6">
          <div 
            className="text-6xl mb-4"
            style={{
              filter: 'drop-shadow(0 0 20px rgba(212, 184, 96, 0.6))',
              animation: 'moonGlow 2s ease-in-out infinite'
            }}
          >
            {currentAnimation.icon}
          </div>
          
          <p className="text-body text-lg text-charcoal leading-relaxed">
            {currentAnimation.content}
          </p>
          
          <div className="pt-6 border-t border-rule/30">
            <p className="text-small text-ash mb-4">
              The spell has been successfully cast. The magic flows through you.
            </p>
            
            <div className="flex justify-center gap-4">
              <button
                onClick={() => setIsModalOpen(false)}
                className="btn btn-secondary"
              >
                Close Portal
              </button>
              <button
                onClick={() => {
                  setIsModalOpen(false)
                  setTimeout(() => setIsModalOpen(true), 300)
                }}
                className="btn btn-primary"
              >
                Cast Again ✨
              </button>
            </div>
          </div>
        </div>
      </MagicalModal>
    </section>
  )
}
