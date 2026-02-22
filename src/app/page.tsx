import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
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
        <Projects />

        {/* Professional Book Demo Section */}
        <section className="py-16 bg-gradient-to-br from-amber-50 to-orange-50">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-4xl font-bold text-center mb-4 text-gray-800" style={{ fontFamily:"var(--font-display)" }}>
              Interactive Portfolio Book
            </h2>
            <p className="text-center mb-8 text-gray-600" style={{ fontFamily:"var(--font-sans)" }}>
              Experience realistic page turning animations with your project showcase
            </p>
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
