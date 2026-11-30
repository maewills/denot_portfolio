import { Handwritten } from "@/components/ornaments/Handwritten";
import { Bookplate } from "@/components/ornaments/Ornaments";
import { makeT, type SlotKey, type Words } from "@/lib/copy/words";
import { PERSON, PROFILES } from "@/lib/site/person";

/** The date stamped beside each row, and its ink. The dates are marks, not
 *  words (numbers only), in brown or black so the pocket's bookplate stays the
 *  one purple stamp in view. Rows past the last take the stamps round again. */
const STAMPS = [
  { date: "26·06·24", ink: "stamp-faded stamp-flat" },
  { date: "06·07·25", ink: "stamp-black stamp-tilt" },
  { date: "14·01·26", ink: "" },
  { date: "12·11·26", ink: "stamp-black stamp-faded stamp-flat" },
  { date: "30·11·26", ink: "stamp-tilt" },
];

/** The slip's rows: her email, then the profiles the footer links to
 *  (src/lib/site/person.ts). */
const LINKS: { slot: SlotKey; href: string; social?: string }[] = [
  { slot: "footer.links.email", href: `mailto:${PERSON.email}` },
  ...PROFILES.filter((profile) => profile.primary || profile.id === "github").map((profile) => ({
    slot: `profile.social.${profile.id}.label` as SlotKey,
    href: profile.href,
    social: profile.id,
  })),
];

/**
 * The library card: a date-due slip in its pocket, listing where to write to.
 * It closes the About section (HowWeWork.tsx). Styles: globals.css, "Ex Libris
 * ornaments". The cookie pop-up is the same pocket with a different slip.
 */
export function LibraryCard({ words }: { words: Words }) {
  const t = makeT(words);
  return (
    <div className="pocket">
      <div className="slip" data-track-location="library-card">
        <p className="slip-head">{t("about.card.title")}</p>
        {LINKS.map((link, i) => (
          <div key={link.slot} className="slip-row">
            <span aria-hidden="true">
              <span className={`stamp stamp-date ${STAMPS[i % STAMPS.length].ink}`}>{STAMPS[i % STAMPS.length].date}</span>
            </span>
            <span>
              <a href={link.href} className="slip-link" {...(link.social ? { target: "_blank", rel: "me noopener", "data-social": link.social } : {})}>
                <span>{t(link.slot)}</span>
              </a>
            </span>
          </div>
        ))}
        <div className="slip-row" aria-hidden="true">
          <span />
          <span>
            <Handwritten text={t("footer.sigil")} className="hand slip-signature" />
          </span>
        </div>
      </div>
      <div className="pocket-front">
        <div className="pocket-label">
          <p>{t("about.card.label")}</p>
        </div>
        <Bookplate top={t("ex.bookplate.top")} bottom={t("ex.bookplate.bottom")} />
      </div>
    </div>
  );
}
