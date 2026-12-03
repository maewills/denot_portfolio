import type { MetadataRoute } from "next";

import { HOME_SCREEN_ICONS, PAPER } from "@/lib/brand/icons";
import { getSiteContent } from "@/lib/content/store";
import { copyText } from "@/lib/copy/slots";
import { DEFAULT_SEASON, THEME_COLOR } from "@/lib/season/season";

/**
 * The web app manifest: what a phone calls Denot, and the stamp it puts on
 * the home screen (docs/brand.md). It opens as the site in the browser, not
 * as an app of its own. Its words are Site Copy slots like any other.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { copy } = await getSiteContent();
  return {
    name: copyText(copy, "meta.site.name"),
    short_name: copyText(copy, "meta.site.name"),
    description: copyText(copy, "meta.site.description"),
    start_url: "/",
    display: "browser",
    // The paper the icons are drawn on, and the default season's browser colour.
    background_color: PAPER,
    theme_color: THEME_COLOR[DEFAULT_SEASON],
    icons: HOME_SCREEN_ICONS.map(({ src, size, purpose }) => ({ src, sizes: `${size}x${size}`, type: "image/png", purpose })),
  };
}
