import { ImageResponse } from "next/og";

import { ORGANIZATION, PERSON } from "@/lib/site/person";

/**
 * The share card every page uses unless it has a picture of its own: the
 * name, the four roles and the studio, on the site's paper.
 */
export const alt = `${PERSON.name}: ${PERSON.roles.join(", ")}. ${ORGANIZATION.name}, ${ORGANIZATION.slogan}.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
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
          {`${ORGANIZATION.name.toUpperCase()} · ${ORGANIZATION.slogan.toUpperCase()}`}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 98, lineHeight: 1.02, letterSpacing: -2 }}>{PERSON.name}</div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 38, color: "#c4520a" }}>
            {PERSON.roles.join("  ·  ")}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#2c1d0a" }}>
          <div>{`${PERSON.jobTitle}, London`}</div>
          <div>denot.app</div>
        </div>
      </div>
    ),
    size,
  );
}
