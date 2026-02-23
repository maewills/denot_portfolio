import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { MeanderingTimeline } from "@/components/MeanderingTimeline";
import { ProfessionalBook } from "@/components/ProfessionalBook";
import { Intro } from "@/components/Intro";
import { WhatWeDo } from "@/components/WhatWeDo";
import { HowWeWork } from "@/components/HowWeWork";
import { WhoWeWorkWith } from "@/components/WhoWeWorkWith";
import { AboutMegan } from "@/components/AboutMegan";
import { Closing } from "@/components/Closing";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { FallingLeaves } from "@/components/FallingLeaves";

export default function Home() {
  return (
    <>
      {/* Global leaf layer — position:fixed, drifts across ALL sections continuously */}
      <FallingLeaves isFixed count={40} minSize={24} maxSize={82} zIndex={8} />

      <Nav />
      <main>
        <Hero />
        
        {/* Meandering Timeline - Novel curved flow between concepts */}
        <MeanderingTimeline />
        
        {/* INTRO Section */}
        <Intro />
        
        {/* Professional Book Demo Section */}
        <section id="work" className="section-compact" style={{ 
          backgroundColor: 'var(--color-paper)',
          borderTop: '1px solid var(--color-rule)',
          borderBottom: '1px solid var(--color-rule)',
        }}>
          <div className="container">
            {/* Header */}
            <div className="text-center mb-12">
              <p className="text-caption mb-6 tracking-widest uppercase">
                ✦ Selected Work ✦
              </p>
              <h2 className="text-display" style={{ 
                fontSize: "clamp(2.8rem,6vw,4.8rem)", 
                color: "var(--color-ink)", 
                lineHeight: 1 
              }}>
                Four quiet labors.
              </h2>
            </div>
            <ProfessionalBook />
          </div>
        </section>

        {/* WHAT WE DO Section */}
        <WhatWeDo />
        
        {/* HOW WE WORK Section */}
        <HowWeWork />
        
        {/* WHO WE WORK WITH Section */}
        <WhoWeWorkWith />
        
        {/* ABOUT MEGAN Section */}
        <AboutMegan />
        
        {/* CLOSING Section */}
        <Closing />
        
        <Contact />
      </main>
      <Footer />
    </>
  );
}
