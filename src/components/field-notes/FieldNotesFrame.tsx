import type React from "react";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { Bat } from "@/components/illustrations/Bat";
import { Moon } from "@/components/illustrations/Moon";
import { Reveal } from "./Reveal";

/**
 * The frame every Field Notes page sits in: the site's own nav at the top,
 * the leaf pile and the walnut footer at the bottom, so a note reads as a
 * page of denot.app rather than a blog bolted on. The ornaments are the
 * site's inline drawings (no images to download), quiet in the margin.
 */
export function FieldNotesFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main className="fn-page" data-track-location="field_notes">
        <div className="fn-ornaments" aria-hidden="true">
          <Moon className="fn-ornament fn-ornament-moon illus-moon-glow" />
          <Bat className="fn-ornament fn-ornament-bat illus-bat" />
        </div>
        <Reveal>{children}</Reveal>
      </main>
      <Footer />
      <UnderLeafSection />
    </>
  );
}
