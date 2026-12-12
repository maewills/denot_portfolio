/**
 * The outlines of the pages whose Page row's body is read by outline
 * (./page-outline.ts): Sponsor, Privacy, Terms, Art, Work and the home page.
 * Each says, in the page's order, which of its Site Copy slots the body holds
 * and how. docs/site-copy.md, "A page's own row", says the same for an editor.
 *
 * Only the page's words are here. Its eyebrow labels, buttons, link words,
 * the alt text of its own pictures and its decorations stay Site Copy rows.
 * The Art page's drawings and chapters and the Work page's themes come from
 * the code's data, so a drawing, chapter or theme added there is in its
 * outline too.
 */
import type { SlotKey } from "@/lib/copy/slots";
import { artSectionKey, drawingKey } from "@/lib/copy/art";
import { themeKey } from "@/lib/copy/portfolio";
import { DRAWINGS, SECTIONS } from "@/lib/site/art";
import { THEMES } from "@/lib/site/portfolio";
import { field, labelled, list, quote, seq, text, type Outline, type Part, type Piece } from "./page-outline";

/** The pages read by outline, by their Page row's Slug. */
export const OUTLINED_SLUGS = ["sponsor", "privacy", "terms", "art", "work", "home"] as const;
export type OutlinedSlug = (typeof OUTLINED_SLUGS)[number];

/** A part whose heading is its title. */
const titled = (title: SlotKey, ...pieces: Piece[]): Part => ({ title, pieces });

/** The date a legal page was last updated, by the label the page shows it with. */
const updated = (slot: SlotKey) => field(slot, ["Updated", "Last updated"], "legal.updated.label");

/** A legal page's contact email, by the label the page shows it with. */
const email = (slot: SlotKey) => field(slot, ["Email"], "legal.email.label");

/** A legal page's closing words, under a divider or a heading called Footnote. */
const footnote = (slot: SlotKey) => ({ also: ["Footnote"], pieces: [text(slot)] });

/** Sponsor (src/app/sponsor): the intro, a part for each way to help, the thanks. */
const sponsor: Outline = {
  opening: [text("support.ui.intro")],
  sections: [
    titled("support.ui.coffee.heading", text("support.ui.coffee.intro")),
    titled("support.ui.sponsor.heading", text("support.ui.sponsor.intro")),
    titled("support.ui.involved.heading", text("support.ui.involved.intro")),
  ],
  closing: { also: ["Thanks", "Thank you"], pieces: [text("support.ui.thanks")] },
};

/** Privacy (src/app/privacy): the date, then each section under its title. */
const privacy: Outline = {
  opening: [updated("privacy.updated")],
  sections: [
    titled(
      "privacy.collect.title",
      text("privacy.collect.intro"),
      labelled("item", [
        ["privacy.collect.logData.label", "privacy.collect.logData"],
        ["privacy.collect.cookies.label", "privacy.collect.cookies"],
        ["privacy.collect.analytics.label", "privacy.collect.analytics"],
      ]),
    ),
    titled("privacy.use.title", text("privacy.use.intro"), list("privacy.use")),
    titled(
      "privacy.cookies.title",
      text("privacy.cookies.intro"),
      labelled("paragraph", [
        ["privacy.cookies.essential.label", "privacy.cookies.essential"],
        ["privacy.cookies.season.label", "privacy.cookies.season"],
        ["privacy.cookies.analytics.label", "privacy.cookies.analytics"],
      ]),
      labelled("item", [
        ["privacy.cookies.posthog.label", "privacy.cookies.posthog"],
        ["privacy.cookies.ga.label", "privacy.cookies.ga"],
      ]),
      text("privacy.cookies.choice"),
    ),
    titled("privacy.security.title", text("privacy.security.body")),
    titled("privacy.thirdParty.title", text("privacy.thirdParty.body")),
    titled("privacy.rights.title", text("privacy.rights.intro"), list("privacy.rights")),
    titled("privacy.contact.title", text("privacy.contact.intro"), email("privacy.contact.email")),
  ],
  closing: footnote("privacy.footnote"),
};

/** Terms (src/app/terms): the date and welcome, then each section under its title. */
const terms: Outline = {
  opening: [updated("terms.updated"), text("terms.welcome")],
  sections: [
    titled("terms.services.title", text("terms.services.body")),
    titled("terms.responsibilities.title", text("terms.responsibilities.intro"), list("terms.responsibilities")),
    titled("terms.ip.title", text("terms.ip.body")),
    titled("terms.clientWork.title", text("terms.clientWork.body")),
    titled("terms.liability.title", text("terms.liability.body")),
    titled("terms.privacy.title", text("terms.privacy.body")),
    titled("terms.termination.title", text("terms.termination.body")),
    titled("terms.changes.title", text("terms.changes.body")),
    titled("terms.contact.title", text("terms.contact.intro"), email("terms.contact.email")),
  ],
  closing: footnote("terms.footnote"),
};

/** Art (src/app/art): the intro; Image-making, with a Heading 3 for each
 *  drawing, its caption, and its alt text; then each chapter, its paragraphs. */
const art: Outline = {
  opening: [text("art.ui.intro")],
  sections: [
    {
      ...titled("art.ui.drawings.heading", text("art.ui.drawings.intro"), field("art.credit", ["Credit"])),
      entries: DRAWINGS.map((_, i) => titled(drawingKey(i + 1, "caption"), field(drawingKey(i + 1, "alt"), ["Alt", "Alt text"]))),
    },
    ...SECTIONS.map((section) => titled(artSectionKey(section.id, "title"), list(artSectionKey(section.id, "body"), { from: "paragraphs" }))),
  ],
};

/** Work (src/app/work): the intro, then each theme, its intro, and the
 *  postscript, its line and a `Link:` line, its link's words, as the About
 *  page's is (./page-about.ts): its heading only names it (the pencilled mark
 *  stays its Site Copy row), and it is known by its name alone, so a heading
 *  of hers after the themes that names nothing is not read into it. A Work row's
 *  Theme names its chapter by these titles (src/lib/pages/work-words.ts, filedUnder). */
const work: Outline = {
  opening: [text("portfolio.ui.intro")],
  sections: [
    ...THEMES.map((theme) => titled(themeKey(theme.id, "title"), text(themeKey(theme.id, "intro")))),
    {
      names: ["portfolio.ui.ps.mark"],
      also: ["P.S.", "PS", "Postscript"],
      byName: true,
      pieces: [text("portfolio.ui.ps.line"), field("portfolio.ui.ps.link", ["Link"])],
    },
  ],
};

/**
 * The home page: each section named, not titled, as its eyebrow label or
 * name (the heading only names it); its words in the places the design has.
 */
const home: Outline = {
  opening: [],
  sections: [
    {
      also: ["Hero"],
      pieces: [
        field("hero.prehead", ["Prehead"]),
        field("hero.title", ["Title"]),
        field("hero.subtitle", ["Subtitle"]),
        text("hero.body"),
      ],
    },
    {
      names: ["intro.label"],
      also: ["Intro"],
      pieces: [field("intro.title", ["Title"]), text("intro.body")],
      entries: [
        // "Denot builds:" and its five places
        titled("intro.builds.heading", list("intro.builds", { max: 5 })),
        // the card's four lines
        { also: ["Cards", "Card"], pieces: [seq("intro.card", 4)] },
      ],
    },
    { names: ["work.label"], also: ["Selected work", "Work"], pieces: [field("work.title", ["Title"])] },
    {
      names: ["about.label"],
      also: ["About"],
      // eight paragraphs, and the pull quote after the fifth, as the design has them
      pieces: [field("about.title", ["Title"]), seq("about.body", 8), quote("about.pullquote", { after: "about.body.5" })],
    },
    {
      names: ["xd.label"],
      also: ["Builds", "Experience design"],
      pieces: [field("xd.title", ["Title"]), text("xd.lead"), list("xd.if", { max: 3 }), text("xd.closing")],
    },
  ],
};

export const OUTLINES: Record<OutlinedSlug, Outline> = { sponsor, privacy, terms, art, work, home };
