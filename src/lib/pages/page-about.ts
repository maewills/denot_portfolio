/**
 * About's Page row: its body read as the About page's words, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { PERSON, PROFILES } from "@/lib/site/person";
import { facetKey, personWithWords, profilesWithWords, questionKey, socialKey } from "@/lib/copy/profile";
import type { SiteCopy } from "@/lib/copy/slots";
import { slotPath } from "@/lib/copy/reader";
import type { T } from "@/lib/copy/words";
import { h2, h3, li, p, type NewBlock } from "./body-blocks";
import { pageWordsCollector, linesOf, matchByName, namesOf, paragraphs, type PageBody, type PageLine, type PageSection, type PageWords, type Said } from "./page-lines";
import { fieldSet, labelLine, splitLabel } from "./field-lines";
import { sortSections, type OwnPage, type OwnPart } from "./page-own";

type AboutPart = "short" | "contact" | "facets" | "questions" | "ps" | "elsewhere";

const ABOUT_PARTS: OwnPart<AboutPart>[] = [
  { part: "short", slot: "profile.ui.short", also: ["In short", "Bio", "Short bio"] },
  // the box under In short: her address, then her profiles
  { part: "contact", slot: "profile.ui.facts.contact", also: ["Contact", "Profiles", "Find me"] },
  { part: "facets", slot: "profile.ui.facets", also: ["Facets", "Four roles", "The four roles"] },
  { part: "questions", slot: "profile.ui.questions", also: ["Questions", "Questions and answers", "FAQ"] },
  // the postscript that ends the page, named by her hand's mark
  { part: "ps", slot: "profile.ui.ps.mark", also: ["P.S.", "PS", "Postscript", "Field Notes"] },
  // no longer on the page: a body written before Contact keeps its profiles here
  { part: "elsewhere", also: ["Elsewhere"] },
];

/** The title page's fields, in the opening words. */
const OPENING_FIELDS = fieldSet({ jobTitle: ["Job title"], roles: ["Roles"] });

/** A facet's fields: its heading, and the words of its link. */
const FACET_FIELDS = fieldSet({ heading: ["Heading"], more: ["Link", "Link text"] });

/** The postscript's field: the words of its link to Field Notes. */
const PS_FIELDS = fieldSet({ link: ["Link", "Link text"] });

/** A profile's line: "GitHub (maewills): Code, experiments and things built in the open". */
const profileText = (profile: { label: string; handle: string; note: string }) => labelLine(`${profile.label} (${profile.handle})`, profile.note);

/** A profile's line read back: its label, its handle and its note (`profileText`). */
function profileLine(text: string) {
  const [head, note] = splitLabel(text);
  const handle = /^(.*?)\s*\(([^()]*)\)$/.exec(head);
  return { name: handle ? handle[1].trim() : head, handle: handle?.[2].trim() ?? "", note };
}

/**
 * An About body's slots. It reads as the page does:
 *
 *  - the opening words: a `Job title:` line, a `Roles:` line (the roles
 *    under her name, with commas between: the whole list), and the line under
 *    them (`profile.tagline`);
 *  - In short: her one-sentence bio (`profile.description`);
 *  - the four facets, by the name the page gives them for screen readers
 *    ("Founder, builder, designer, artist"): each Heading 3 a facet's role,
 *    with a `Heading:` line and a `Link:` line (its link's words), its other
 *    lines its paragraphs (the whole list);
 *  - Questions: each Heading 3 a question, its lines the answer; the whole list;
 *  - Contact: each list item a profile, "Label (handle): note" (the box
 *    under In short, beside her address);
 *  - P.S.: the postscript that ends the page, its line (`profile.ui.ps.line`)
 *    and a `Link:` line, the words of its link to Field Notes. The note under
 *    the line is Field Notes' own intro, not written here;
 *  - Elsewhere, no longer on the page: a body written before it had a
 *    Contact part gives its profiles here, matched by label alone.
 */
function aboutWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put, count, list } = pageWordsCollector();
  const { known } = sortSections(body, ABOUT_PARTS, copy);

  const tagline: PageLine[] = [];
  for (const line of linesOf(body.opening)) {
    const field = OPENING_FIELDS.read(line.text);
    if (!field) tagline.push(line);
    else if (field[0] === "jobTitle") put("profile.jobTitle", field[1], line);
    else
      list(
        slotPath("profile", "role"),
        field[1].split(/\s*[,\u00b7]\s*/).map((text) => ({ text, edited: line.edited })),
      );
  }
  put("profile.tagline", paragraphs(tagline), tagline);
  const short = linesOf(known.short);
  put("profile.description", paragraphs(short), short);

  const facets = known.facets?.entries ?? [];
  matchByName(
    facets.map((facet) => facet.name),
    PERSON.facets.map((_, i) => namesOf(copy, facetKey(i + 1, "role"))),
  ).forEach((at, j) => {
    if (at === undefined) return;
    const n = at + 1;
    put(facetKey(n, "role"), facets[j].name, facets[j]);
    const lines: Said[] = [];
    for (const line of facets[j].lines) {
      const field = FACET_FIELDS.read(line.text);
      if (!field) lines.push(line);
      else put(facetKey(n, field[0]), field[1], line);
    }
    list(facetKey(n, "body"), lines);
  });

  const questions = (known.questions?.entries ?? []).filter((entry) => entry.name);
  questions.forEach((question, i) => {
    put(questionKey(i + 1, "q"), question.name, question);
    put(questionKey(i + 1, "a"), paragraphs(question.lines), question.lines);
  });
  count(slotPath("profile", "question"), questions.length, questions.flatMap((question) => [question, ...question.lines]));

  // the postscript: its line, and its link's words
  const said: PageLine[] = [];
  for (const line of linesOf(known.ps)) {
    const field = PS_FIELDS.read(line.text);
    if (field) put("profile.ui.ps.link", field[1], line);
    else said.push(line);
  }
  put("profile.ui.ps.line", paragraphs(said), said);

  // list items only: a paragraph there is a note to herself, never a link
  const items = (part?: PageSection) => linesOf(part).filter((line) => line.item);

  // the profiles: the Contact part's, where one renamed in its place is
  // still that profile; or, in a body that has no Contact part yet,
  // Elsewhere's lines that name one (where they were written first), so
  // another line there is never taken for the profile in its place
  const profiles = (known.contact ? items(known.contact) : items(known.elsewhere)).map((line) => ({
    ...profileLine(line.text),
    edited: line.edited,
  }));
  matchByName(
    profiles.map((profile) => profile.name),
    PROFILES.map((profile) => namesOf(copy, socialKey(profile.id, "label"))),
    { byPlace: Boolean(known.contact) },
  ).forEach((at, j) => {
    if (at === undefined) return;
    const { id } = PROFILES[at];
    put(socialKey(id, "label"), profiles[j].name, profiles[j]);
    put(socialKey(id, "handle"), profiles[j].handle, profiles[j]);
    put(socialKey(id, "note"), profiles[j].note, profiles[j]);
  });
  return words;
}

// ---------------------------------------------------------------- writing

function aboutBlocks(t: T): NewBlock[] {
  const person = personWithWords(t);
  return [
    OPENING_FIELDS.line("jobTitle", person.jobTitle),
    OPENING_FIELDS.line("roles", person.roles.join(", ")),
    p(person.tagline),
    h2(t("profile.ui.short")),
    p(person.description),
    h2(t("profile.ui.facts.contact")),
    ...profilesWithWords(t).map((profile) => li(profileText(profile))),
    h2(t("profile.ui.facets")),
    ...person.facets.flatMap((facet) => [h3(facet.role), FACET_FIELDS.line("heading", facet.heading), ...facet.body.map(p), FACET_FIELDS.line("more", facet.more)]),
    h2(t("profile.ui.questions")),
    ...person.questions.flatMap(({ q, a }) => [h3(q), p(a)]),
    h2(t("profile.ui.ps.mark")),
    p(t("profile.ui.ps.line")),
    PS_FIELDS.line("link", t("profile.ui.ps.link")),
  ];
}

/** The About page, as ./page-body.ts reads and writes it. */
export const ABOUT_PAGE: OwnPage = { words: aboutWords, blocks: aboutBlocks, slots: ["cv.", "profile."] };
