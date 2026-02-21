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
const BAT_FRAMES = [
  "/bat%201.png",
  "/bat%202.png",
  "/bat%203.png",
  "/bat%204.png",
  "/bat%205.png",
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
      {/*
        Global leaf layer — position:fixed so leaves drift across ALL sections
        continuously. zIndex sits above content but below nav (Nav is z-50+).
        count=22 gives a dense-but-not-overwhelming shower.
        includeBats adds 3 bat sprites for spooky depth.
      */}
      <FallingLeaves isFixed count={22} minSize={14} maxSize={42} zIndex={8} includeBats />

      <Nav />
      <main>
        <Hero />

        {/* Cat parade — hero → projects */}
        <CharacterStage height={72} background="var(--color-midnight)">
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

        {/* Bat flurry — projects → skills */}
        <CharacterStage height={60} background="linear-gradient(180deg,var(--color-midnight) 0%,#f2e4c4 100%)">
          <WalkingSprite
            frames={BAT_FRAMES}
            bottom="10px"
            direction="rtl"
            duration={10}
            delay={0}
            width={80}
            height={60}
          />
          <WalkingSprite
            frames={BAT_FRAMES}
            bottom="30px"
            direction="ltr"
            duration={13}
            delay={3}
            width={60}
            height={50}
            scale={0.75}
          />
        </CharacterStage>

        <Skills />

        {/* Mummy stumble — skills → about */}
        <CharacterStage height={72} background="linear-gradient(180deg,#e8d0a0 0%,#f4e6c8 100%)">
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
