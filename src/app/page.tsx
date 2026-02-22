import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Skills } from "@/components/Skills";
import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { FallingLeaves } from "@/components/FallingLeaves";
import { ProfessionalBook } from "@/components/ProfessionalBook";

export default function Home() {
  return (
    <>
      {/* Global leaf layer — position:fixed, drifts across ALL sections continuously */}
      <FallingLeaves isFixed count={40} minSize={24} maxSize={82} zIndex={8} />

      <Nav />
      <main>
        <Hero />

        {/* Professional Book Demo Section */}
        <section className="py-16" style={{ 
          backgroundColor: 'var(--color-paper)',
          borderTop: '1px solid var(--color-rule)',
          borderBottom: '1px solid var(--color-rule)',
          paddingTop: '5rem',
          paddingBottom: '6rem',
        }}>
          <div className="max-w-6xl mx-auto px-4 lg:px-10">
            {/* Header */}
            <div className="proj-header mb-10 text-center">
              <p className="mb-3 tracking-widest uppercase"
                style={{ fontFamily:"var(--font-sans)", fontSize:"0.62rem", color:"var(--color-ash)", letterSpacing:"0.26em" }}>
                ✦ Selected Work ✦
              </p>
              <h2 style={{ fontFamily:"var(--font-display)", fontSize:"clamp(2.8rem,6vw,4.8rem)", color:"var(--color-ink)", letterSpacing:"-0.025em", lineHeight:1 }}>
                Four quiet labors.
              </h2>
            </div>
            <ProfessionalBook />
          </div>
        </section>

        <Skills />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
