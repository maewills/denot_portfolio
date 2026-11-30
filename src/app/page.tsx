"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { ProfessionalBook } from "@/components/ProfessionalBook";
import { Intro } from "@/components/Intro";
import { HowWeWork } from "@/components/HowWeWork";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { Footer } from "@/components/Footer";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { FallingLeaves } from "@/components/FallingLeaves";
import { TwinklingStars } from "@/components/TwinklingStars";

export default function Home() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <>
      {/* Twinkling stars on initial load */}
      <TwinklingStars />
      
      {/* Global leaf layer — position:fixed, drifts across ALL sections continuously.
          zIndex 12 places leaves above the hero purple overlay (z-index 10) so they
          are visible from the very first second on mobile. Count is halved on mobile
          to keep GPU/CPU load manageable. */}
      <FallingLeaves isFixed count={isMobile ? 20 : 40} minSize={24} maxSize={82} zIndex={12} />

      <Nav />
      <main>
        <Hero />
        
        {/* INTRO Section */}
        <Intro />
        
        {/* Professional Book Demo Section */}
        <section id="work" className="min-h-screen relative overflow-hidden" style={{ 
          backgroundColor: "#EDDBA9",
          paddingBottom: "0rem !important",
          paddingTop: isMobile ? "1rem" : "2rem",
          minHeight: "60vh"
        }}>
          {/* No gradient overlay - seamless blend with Hero fade */}

          {/* Main content */}
          <div className="container relative z-10 w-full" style={{ 
            maxWidth: "100%",
            backgroundColor: "#EDDBA9",
            paddingBottom: "0rem",
            paddingTop: isMobile ? "0.25rem" : "2rem"
          }}>
            <div className={isMobile ? "space-y-2" : "space-y-4 md:space-y-12"}>
              {/* Section label */}
              <div className="section-label">
                ✦ Selected Work ✦
              </div>

              {/* Main statement */}
              <div>
                <div className="max-w-[100%] lg:max-w-[85%] pb-1 md:pb-2">
                  <p className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ 
                    color: "var(--color-ink)",
                    fontWeight: 300,
                    paddingBottom: isMobile ? "0rem" : "0.5rem"
                  }}>
                    Where story meets structure.
                  </p>
                </div>

                <ProfessionalBook />

                <p style={{ textAlign: "center", paddingBottom: "2.5rem", position: "relative", zIndex: 30 }}>
                  <Link href="/work" className="pg-more-link">All work, as pages →</Link>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* HOW WE WORK Section */}
        <HowWeWork />
        
        {/* EXPERIENCE DESIGN Section */}
        <BeforeAfterSlider />
      </main>
      <Footer />
      <UnderLeafSection />
    </>
  );
}
