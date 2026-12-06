import { ImageResponse } from "next/og";

import { getSiteContent } from "@/lib/content/store";
import { personWithWords } from "@/lib/copy/profile";
import { copyText, type SlotKey } from "@/lib/copy/slots";

/**
 * The share card a page uses when Notion has no picture for it
 * (drawnPicture, src/lib/seo/metadata.ts): her name, the four roles and the
 * studio, on the site's paper. Its words are Site Copy slots.
 *
 * A route of its own, not Next's `opengraph-image` file: that file would be
 * every page's share picture whatever its metadata says, and a picture set in
 * Notion must win.
 */
const size = { width: 1200, height: 630 };
export const revalidate = 60;

export async function GET() {
  const { copy } = await getSiteContent();
  const t = (key: SlotKey) => copyText(copy, key);
  const person = personWithWords(t);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #f2e4c4 0%, #eddba9 60%, #e3c98a 100%)",
          color: "#1a0f02",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 26, letterSpacing: 8, color: "#8a3a05" }}>
          <div style={{ width: 64, height: 2, background: "#c4520a", marginRight: 24 }} />
          {t("meta.site.name").toUpperCase()}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 98, lineHeight: 1.02, letterSpacing: -2 }}>{t("meta.site.author")}</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 38, color: "#c4520a" }}>{person.roles.join("  ·  ")}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#2c1d0a" }}>
          <div>{`${person.jobTitle}, ${t("jsonld.person.locality")}`}</div>
          <div>{t("links.ui.home")}</div>
        </div>
      </div>
    ),
    size,
  );
}
