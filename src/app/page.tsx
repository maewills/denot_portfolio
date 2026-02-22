import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Projects } from "@/components/Projects";
import { Skills } from "@/components/Skills";
import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { WalkingSprite } from "@/components/WalkingSprite";
import { FallingLeaves } from "@/components/FallingLeaves";

/* ── Sprite frame arrays ─────────────────────────────────────────────────── */
const CAT_FRAMES = [
  "/cat%201.png",
  "/cat%202.png",
  "/cat%203.png",
];
const MUMMY_FRAMES = [
  "/mummy.png",
  "/mummy%202.png",
];

/* ── Interstitial stage — thin strip for walking characters ──────────────── */
function CharacterStage({
  children,
  height = 80,
  background = "transparent",
}: {
  children: React.ReactNode;
  height?: number;
  background?: string;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: "relative",
        width: "100%",
        height,
        overflow: "hidden",
        background,
        flexShrink: 0,
      }}
    >
      {children}
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* Global leaf layer — position:fixed, drifts across ALL sections continuously */}
      <FallingLeaves isFixed count={40} minSize={24} maxSize={82} zIndex={8} />

      <Nav />
      <main>
        <Hero />

        {/* Cat parade — hero → projects */}
        <CharacterStage height={72} background="transparent">
          <WalkingSprite
            frames={CAT_FRAMES}
            bottom="0px"
            direction="ltr"
            duration={14}
            delay={0.5}
            width={90}
            height={80}
          />
        </CharacterStage>

        <Projects />

        <Skills />

        {/* Mummy stumble — skills → about */}
        <CharacterStage height={72} background="transparent">
          <WalkingSprite
            frames={MUMMY_FRAMES}
            bottom="0px"
            direction="ltr"
            duration={16}
            delay={2}
            width={90}
            height={90}
          />
        </CharacterStage>

        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
