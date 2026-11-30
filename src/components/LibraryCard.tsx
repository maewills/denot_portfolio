import { Bookplate } from "@/components/ornaments/Ornaments";
import { makeT, type SlotKey, type Words } from "@/lib/copy/words";

/** The slip's rows: a link and the date it was stamped. The dates are marks,
 *  not words (numbers only), in brown or black ink so the pocket's bookplate
 *  stays the one purple stamp in view. */
const LINKS: { slot: SlotKey; href: string; external?: boolean; date: string; ink: string }[] = [
  { slot: "footer.links.email", href: "mailto:hello@denot.app", date: "26·06·24", ink: "stamp-faded stamp-flat" },
  { slot: "footer.links.github", href: "https://github.com/guttermoon", external: true, date: "06·07·25", ink: "stamp-black stamp-tilt" },
  { slot: "footer.links.linkedin", href: "https://www.linkedin.com/in/maewills/", external: true, date: "14·01·26", ink: "" },
  { slot: "footer.links.portfolio", href: "/portfolio", external: true, date: "12·11·26", ink: "stamp-black stamp-faded stamp-flat" },
  { slot: "footer.links.fieldNotes", href: "/field-notes", date: "30·11·26", ink: "stamp-tilt" },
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
        {LINKS.map((link) => (
          <div key={link.slot} className="slip-row">
            <span aria-hidden="true">
              <span className={`stamp stamp-date ${link.ink}`}>{link.date}</span>
            </span>
            <span>
              <a href={link.href} className="slip-link" {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                <span>{t(link.slot)}</span>
              </a>
            </span>
          </div>
        ))}
        <div className="slip-row" aria-hidden="true">
          <span />
          <span>
            <span className="hand slip-signature">{t("footer.sigil")}</span>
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
