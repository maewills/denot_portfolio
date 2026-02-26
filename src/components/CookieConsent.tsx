"use client";

import { useState, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import Link from "next/link";
import posthog from "posthog-js";

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [hasConsented, setHasConsented] = useState(false);
  const consentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check if user has already consented
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      setIsVisible(true);
      // Animate in after a short delay
      setTimeout(() => {
        if (consentRef.current) {
          gsap.fromTo(consentRef.current,
            { y: 100, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, ease: "power3.out" }
          );
        }
      }, 1000);
    } else {
      setHasConsented(true);
    }
  }, []);

  const acceptAll = () => {
    localStorage.setItem('cookie-consent', 'all');
    localStorage.setItem('analytics-consent', 'true');
    setHasConsented(true);
    
    // Initialize PostHog with consent
    if (process.env.NEXT_PUBLIC_POSTHOG_KEY) {
      posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com',
        person_profiles: 'identified_only',
        loaded: (posthog) => {
          console.log('PostHog initialized with user consent - EU Region');
        },
      });
    }
    
    // Animate out
    if (consentRef.current) {
      gsap.to(consentRef.current, {
        y: 100,
        opacity: 0,
        duration: 0.6,
        ease: "power3.in",
        onComplete: () => setIsVisible(false)
      });
    }
  };

  const acceptEssential = () => {
    localStorage.setItem('cookie-consent', 'essential');
    localStorage.setItem('analytics-consent', 'false');
    setHasConsented(true);
    
    // Animate out
    if (consentRef.current) {
      gsap.to(consentRef.current, {
        y: 100,
        opacity: 0,
        duration: 0.6,
        ease: "power3.in",
        onComplete: () => setIsVisible(false)
      });
    }
  };

  if (!isVisible || hasConsented) return null;

  return (
    <div 
      ref={consentRef}
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '20px',
        right: '20px',
        maxWidth: '500px',
        margin: '0 auto',
        zIndex: 1000,
        background: 'linear-gradient(135deg, #f0ddb0 0%, #e8ceaa 40%, #d8bc80 100%)',
        borderRadius: '8px',
        border: '2px solid rgba(139, 69, 19, 0.3)',
        boxShadow: '0 8px 32px rgba(26,15,2,0.2), inset 0 0 20px rgba(26,15,2,0.05)',
        padding: '24px',
        fontFamily: 'var(--font-serif)',
      }}
    >
      {/* Paper texture overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'repeating-linear-gradient(0deg, transparent, transparent 29px, rgba(26,15,2,0.04) 30px)',
        borderRadius: '6px',
        pointerEvents: 'none',
      }} />
      
      {/* Corner decorations */}
      <div style={{
        position: 'absolute',
        top: '12px',
        left: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderTopWidth: '2px',
        borderLeftWidth: '2px',
      }} />
      <div style={{
        position: 'absolute',
        top: '12px',
        right: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderTopWidth: '2px',
        borderRightWidth: '2px',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderBottomWidth: '2px',
        borderLeftWidth: '2px',
      }} />
      <div style={{
        position: 'absolute',
        bottom: '12px',
        right: '12px',
        width: '16px',
        height: '16px',
        borderColor: 'rgba(139, 69, 19, 0.4)',
        borderStyle: 'solid',
        borderWidth: '0',
        borderBottomWidth: '2px',
        borderRightWidth: '2px',
      }} />

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <span style={{ fontSize: '1.2rem', marginRight: '8px' }}>🍪</span>
          <h3 style={{
            margin: 0,
            fontSize: '1.1rem',
            color: '#2c1810',
            fontFamily: 'var(--font-display)',
            letterSpacing: '-0.02em',
            fontWeight: 'normal',
          }}>
            Privacy & Cookies
          </h3>
        </div>

        {/* Content */}
        <p style={{
          margin: '0 0 20px 0',
          fontSize: '0.9rem',
          lineHeight: 1.5,
          color: '#6b4423',
          fontFamily: 'var(--font-sans)',
        }}>
          We use cookies to enhance your experience and analyze site traffic.{" "}
          <Link 
            href="/privacy"
            style={{
              color: '#8B4513',
              textDecoration: 'underline',
              fontWeight: '500',
            }}
          >
            Learn more
          </Link>
        </p>

        {/* Buttons */}
        <div style={{
          display: 'flex',
          gap: '12px',
          flexDirection: typeof window !== 'undefined' && window.innerWidth >= 480 ? 'row' : 'column',
        }}>
          <button
            onClick={acceptAll}
            className="btn btn-primary"
            style={{
              width: '100%',
            }}
          >
            Accept All
          </button>
          
          <button
            onClick={acceptEssential}
            className="btn btn-secondary"
            style={{
              width: '100%',
            }}
          >
            Essential Only
          </button>
        </div>
      </div>
    </div>
  );
}
