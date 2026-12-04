import type React from "react";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { Postmark } from "@/components/ornaments/Ornaments";
import { getSiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { FRAME_SLOTS } from "@/lib/copy/surfaces";
import { Reveal } from "./Reveal";

/**
 * The frame every Field Notes page sits in: the site's own nav at the top,
 * the leaf pile and the walnut footer at the bottom, so a note reads as a
 * page of denot.app rather than a blog bolted on. A postmark sits in the
 * top corner: the section's name round the ring (`name`), and on a note the
 * day it was published (`date`, in numbers). Its words stay clear of
 * summer's glow over the foot (GroundGlow.tsx).
 */
export async function FieldNotesFrame({ name, date, children }: { name: string; date?: string; children: React.ReactNode }) {
  const words = resolveCopy((await getSiteContent()).copy, FRAME_SLOTS);
  return (
    <>
      <Nav words={words} />
      <main className="fn-page" data-ground-clear="" data-track-location="field_notes">
        <div className="fn-ornaments" aria-hidden="true">
          <Postmark top={name} bottom={words["ex.stamp.1"] ?? ""} date={date} />
        </div>
        <Reveal>{children}</Reveal>
      </main>
      <Footer />
      <UnderLeafSection words={words} />
    </>
  );
}
