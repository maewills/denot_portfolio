"use client";

import { useState, useEffect } from "react";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { ProfessionalBook } from "@/components/ProfessionalBook";
import { Intro } from "@/components/Intro";
import { HowWeWork } from "@/components/HowWeWork";
import { BeforeAfterSlider } from "@/components/BeforeAfterSlider";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { FallingLeaves } from "@/components/FallingLeaves";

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
      {/* Global leaf layer — position:fixed, drifts across ALL sections continuously */}
      <FallingLeaves isFixed count={40} minSize={24} maxSize={82} zIndex={8} />

      <Nav />
      <main>
        <Hero />
        
        {/* INTRO Section */}
        <Intro />
        
        {/* Professional Book Demo Section */}
        <section id="work" className="section min-h-screen flex items-center justify-center relative overflow-hidden" style={{ 
          backgroundColor: "#EDDBA9",
          paddingBottom: "1rem",
          paddingTop: isMobile ? "2rem" : "var(--section-padding-y)"
        }}>
          {/* No gradient overlay - seamless blend with Hero fade */}

          {/* Main content */}
          <div className="container relative z-10 w-full">
            <div className="space-y-4 md:space-y-12">
              {/* Section label */}
              <div className="section-label">
                ✦ Selected Work ✦
              </div>

              {/* Main statement */}
              <div>
                <div className="max-w-[100%] lg:max-w-[85%] pb-4 md:pb-16">
                  <p className="text-display text-3xl md:text-4xl lg:text-6xl leading-tight" style={{ 
                    color: "var(--color-ink)",
                    fontWeight: 300,
                    paddingBottom: isMobile ? "1rem" : "4rem"
                  }}>
                    Where story meets structure.
                  </p>
                </div>

                <ProfessionalBook />
              </div>
            </div>
          </div>
        </section>

        {/* HOW WE WORK Section */}
        <HowWeWork />
        
        {/* BEFORE/AFTER SLIDER Section */}
        <BeforeAfterSlider />
        
        <Contact />
      </main>
      <Footer />
    </>
  );
}
