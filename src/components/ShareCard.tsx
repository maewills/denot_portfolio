/**
 * A share card drawn on the site's paper, for a link shared where Notion has
 * no picture for it: Megan's (src/app/opengraph-image/route.tsx) and each
 * Field Note's (src/app/field-notes/[slug]/share-card/route.tsx). Drawn by
 * `next/og`, which lays out every box with more than one child as a flex box.
 */

/** A share card's size: what Open Graph, LinkedIn and X show at full width. */
export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

type ShareCardProps = {
  /** The line at the top, after a rule, set in capitals. */
  kicker: string;
  /** What the card is of: her name, a note's title. */
  headline: string;
  /** The headline's size, so a long one still fits. */
  headlineSize?: number;
  /** The line under the headline, in the site's orange. */
  subline: string;
  /** The foot, left and right. */
  footLeft: string;
  footRight: string;
};

/** The headline's size for its length: her name is set at 98; a long title smaller, to fit three lines. */
export function headlineSizeFor(text: string): number {
  const length = text.length;
  if (length <= 30) return 92;
  if (length <= 50) return 76;
  if (length <= 75) return 64;
  return 56;
}

export function ShareCard({ kicker, headline, headlineSize = 98, subline, footLeft, footRight }: ShareCardProps) {
  return (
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
        {kicker.toUpperCase()}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: headlineSize, lineHeight: 1.02, letterSpacing: -2 }}>{headline}</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 38, color: "#c4520a" }}>{subline}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#2c1d0a" }}>
        <div>{footLeft}</div>
        <div>{footRight}</div>
      </div>
    </div>
  );
}
