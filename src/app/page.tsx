import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { ProfessionalBook } from "@/components/ProfessionalBook";
import { Intro } from "@/components/Intro";
import { HowWeWork } from "@/components/HowWeWork";
import { WhoWeWorkWith } from "@/components/WhoWeWorkWith";
import { AboutMegan } from "@/components/AboutMegan";
import { HorizontalScroll } from "@/components/HorizontalScroll";
import { Closing } from "@/components/Closing";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { FallingLeaves } from "@/components/FallingLeaves";
import { MagicalModalTest } from "@/components/MagicalModalTest";
import { ElegantModalTest } from "@/components/ElegantModalTest";

export default function Home() {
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
        <section id="work" style={{ 
          backgroundColor: '#ECDBA9',
          paddingTop: '2rem',
          paddingBottom: '2rem',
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
                Where story meets structure.
              </h2>
            </div>
            <ProfessionalBook />
          </div>
        </section>

        {/* MAGICAL MODAL TEST Section */}
        <MagicalModalTest />

        {/* ELEGANT MODAL TEST Section */}
        <ElegantModalTest />

        {/* HOW WE WORK Section */}
        <HowWeWork />
        
        {/* WHO WE WORK WITH Section */}
        <WhoWeWorkWith />
        
        {/* ABOUT MEGAN Section */}
        <AboutMegan />
        
        {/* CLOSING Section */}
        <Closing />
        
        {/* HORIZONTAL SCROLL Section */}
        <HorizontalScroll />
        
        <Contact />
      </main>
      <Footer />
    </>
  );
}
