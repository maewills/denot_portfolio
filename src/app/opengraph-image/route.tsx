import { ImageResponse } from "next/og";

import { SHARE_CARD_SIZE, ShareCard } from "@/components/ShareCard";
import { getSiteContent } from "@/lib/content/store";
import { personWithWords } from "@/lib/copy/profile";
import { copyReader } from "@/lib/copy/slots";

/**
 * The share card a page uses when Notion has no picture for it
 * (drawnPicture, src/lib/seo/metadata.ts): her name, the four roles and the
 * studio, on the site's paper. Its words are Site Copy slots.
 *
 * A route of its own, not Next's `opengraph-image` file: that file would be
 * every page's share picture whatever its metadata says, and a picture set in
 * Notion must win. A Field Note's own card is drawn the same way
 * (src/app/field-notes/[slug]/share-card/route.tsx).
 */
export const revalidate = 60;

export async function GET() {
  const { copy } = await getSiteContent();
  const t = copyReader(copy);
  const person = personWithWords(t);
  return new ImageResponse(
    <ShareCard
      kicker={t("meta.site.name")}
      headline={t("meta.site.author")}
      subline={person.roles.join("  ·  ")}
      footLeft={`${person.jobTitle}, ${t("jsonld.person.locality")}`}
      footRight={t("links.ui.home")}
    />,
    SHARE_CARD_SIZE,
  );
}
