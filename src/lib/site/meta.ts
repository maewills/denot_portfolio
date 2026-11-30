/**
 * Page metadata for the About, CV, Work, Art and Links pages, said one way:
 * title, description, canonical address and share card.
 *
 * A page that sets its own `openGraph` no longer inherits the site's share
 * image, so the image is named here for every page.
 */
import type { Metadata } from "next";

import { ORGANIZATION, PERSON } from "./person";

/** The generated card (src/app/opengraph-image.tsx). */
export const SHARE_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${PERSON.name}: ${PERSON.roles.join(", ")}` };

export function pageMeta({
  title,
  description,
  path,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "profile" | "article";
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      type,
      url: path,
      siteName: ORGANIZATION.name,
      locale: "en_GB",
      images: [SHARE_IMAGE],
      ...(type === "profile" ? { firstName: PERSON.givenName, lastName: PERSON.familyName } : {}),
      ...(type === "article" ? { authors: [PERSON.name] } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  };
}
