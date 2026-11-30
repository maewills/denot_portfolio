import type React from "react";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { Bat } from "@/components/illustrations/Bat";
import { Moon } from "@/components/illustrations/Moon";
import { Reveal } from "@/components/field-notes/Reveal";

/**
 * The frame the About and Work pages sit in, the same one Field Notes uses:
 * the site's nav above, the leaf pile and walnut footer below. `location`
 * names the page for analytics (contact_clicked's `location`).
 */
export function PageFrame({ location, children }: { location: string; children: React.ReactNode }) {
  return (
    <>
      <Nav />
      <main className="fn-page" data-track-location={location}>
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
