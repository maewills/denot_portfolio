import type React from "react";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { Bat } from "@/components/illustrations/Bat";
import { Moon } from "@/components/illustrations/Moon";
import { Reveal } from "@/components/field-notes/Reveal";
import { getSiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { FRAME_SLOTS } from "@/lib/copy/surfaces";

/**
 * The frame the About, CV, Work and Art pages sit in, the same one Field
 * Notes uses: the site's nav above, the leaf pile and walnut footer below.
 * `location` names the page for analytics (contact_clicked's `location`).
 */
export async function PageFrame({ location, children }: { location: string; children: React.ReactNode }) {
  const words = resolveCopy((await getSiteContent()).copy, FRAME_SLOTS);
  return (
    <>
      <Nav words={words} />
      <main className="fn-page" data-track-location={location}>
        <div className="fn-ornaments" aria-hidden="true">
          <Moon className="fn-ornament fn-ornament-moon illus-moon-glow" />
          <Bat className="fn-ornament fn-ornament-bat illus-bat" />
        </div>
        <Reveal>{children}</Reveal>
      </main>
      <Footer />
      <UnderLeafSection words={words} />
    </>
  );
}
