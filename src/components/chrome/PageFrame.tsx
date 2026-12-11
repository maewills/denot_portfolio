import type React from "react";

import { Footer } from "@/components/chrome/Footer";
import { Nav } from "@/components/chrome/Nav";
import { MAIN_ID } from "@/components/chrome/SkipLink";
import { UnderLeafSection } from "@/components/UnderLeafSection";
import { Postmark } from "@/components/ornaments/Ornaments";
import { Reveal } from "@/components/Reveal";
import { getSiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { FRAME_SLOTS } from "@/lib/copy/surfaces";

/** The words round a page's postmark, when it is not the site's own stamp. */
export type PostmarkWords = {
  /** Round the top of the ring: a section's name. */
  top: string;
  /** Across the middle, in numbers: the day a note was published. */
  date?: string;
};

/**
 * The frame every page but the home page sits in: the site's nav above, the
 * leaf pile and walnut footer below. `location` names the page for analytics
 * (contact_clicked's `location`). A postmark sits in the top corner: the
 * site's own stamp, or `postmark` for a section that names itself there.
 * Its words stay clear of summer's glow over the foot (GroundGlow.tsx).
 */
export async function PageFrame({
  location,
  postmark,
  children,
}: {
  location: string;
  postmark?: PostmarkWords;
  children: React.ReactNode;
}) {
  const words = resolveCopy((await getSiteContent()).copy, FRAME_SLOTS);
  const stamp = words["ex.stamp.1"] ?? "";
  return (
    <>
      <Nav words={words} />
      <main id={MAIN_ID} className="page-frame" data-ground-clear="" data-track-location={location}>
        <div className="page-ornaments" aria-hidden="true">
          {postmark ? (
            <Postmark top={postmark.top} bottom={stamp} date={postmark.date} />
          ) : (
            <Postmark top={stamp} bottom={words["ex.stamp.3"] ?? ""} />
          )}
        </div>
        <Reveal>{children}</Reveal>
      </main>
      <Footer />
      <UnderLeafSection words={words} />
    </>
  );
}
