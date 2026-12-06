/**
 * About's Page row: its body read as the About page's words, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { PERSON, PROFILES } from "@/lib/site/person";
import { personWithWords, profilesWithWords } from "@/lib/copy/pages";
import type { SiteCopy } from "@/lib/copy/slots";
import { slotPath } from "@/lib/copy/reader";
import type { T } from "@/lib/copy/words";
import { gather, h2, h3, li, linesOf, matchByName, namesOf, p, paragraphs, type NotionBlock, type PageBody, type PageLine, type PageWords } from "./page-outline";
import { fieldLine, fieldOf, labels, sortSections, splitAt, type OwnPage, type OwnPart } from "./page-own";

type AboutPart = "short" | "facets" | "questions" | "elsewhere"

const ABOUT_PARTS: OwnPart<AboutPart>[] = [
  { part: "short", slot: "profile.ui.short", also: ["In short", "Bio", "Short bio"] },
  { part: "facets", slot: "profile.ui.facets", also: ["Facets", "Four roles", "The four roles"] },
  { part: "questions", slot: "profile.ui.questions", also: ["Questions", "Questions and answers", "FAQ"] },
  { part: "elsewhere", slot: "profile.ui.elsewhere", also: ["Elsewhere", "Profiles", "Find me"] },
];

/** The title page's fields, in the opening words. */
const OPENING_FIELDS = labels<"jobTitle" | "roles">([
  ["Job title", "jobTitle"],
  ["Roles", "roles"],
]);

/** A facet's fields: its heading, and the words of its link. */
const FACET_FIELDS = labels<"heading" | "more">([
  ["Heading", "heading"],
  ["Link", "more"],
  ["Link text", "more"],
]);

/** A profile's line: "GitHub (maewills): Code, experiments and things built in the open". */
function profileLine(text: string) {
  const [head, note] = splitAt(text);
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
 *  - Elsewhere: each list item a profile, "Label (handle): note".
 */
function aboutWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put, list } = gather();
  const { known } = sortSections(body, ABOUT_PARTS, copy);

  const tagline: PageLine[] = [];
  for (const line of linesOf(body.opening)) {
    const field = fieldOf(line.text, OPENING_FIELDS);
    if (!field) tagline.push(line);
    else if (field[0] === "jobTitle") put("profile.jobTitle", field[1]);
    else list(slotPath("profile", "role"), field[1].split(/\s*[,\u00b7]\s*/));
  }
  put("profile.tagline", paragraphs(tagline));
  put("profile.description", paragraphs(linesOf(known.short)));

  const facets = known.facets?.entries ?? [];
  matchByName(
    facets.map((facet) => facet.name),
    PERSON.facets.map((_, i) => namesOf(copy, `profile.facet.${i + 1}.role`)),
  ).forEach((at, j) => {
    if (at === undefined) return;
    const n = at + 1;
    put(`profile.facet.${n}.role`, facets[j].name);
    const lines: string[] = [];
    for (const line of facets[j].lines) {
      const field = fieldOf(line.text, FACET_FIELDS);
      if (!field) lines.push(line.text);
      else put(field[0] === "heading" ? `profile.facet.${n}.heading` : `profile.facet.${n}.more`, field[1]);
    }
    list(slotPath("profile", "facet", n, "body"), lines);
  });

  const questions = (known.questions?.entries ?? []).filter((entry) => entry.name);
  questions.forEach((question, i) => {
    put(`profile.question.${i + 1}.q`, question.name);
    put(`profile.question.${i + 1}.a`, paragraphs(question.lines));
  });
  if (questions.length) words.lists[slotPath("profile", "question")] = questions.length;

  // list items only: a paragraph there is a note to herself, never a profile
  const profiles = linesOf(known.elsewhere)
    .filter((line) => line.item)
    .map((line) => profileLine(line.text));
  matchByName(
    profiles.map((profile) => profile.name),
    PROFILES.map((profile) => namesOf(copy, `profile.social.${profile.id}.label`)),
  ).forEach((at, j) => {
    if (at === undefined) return;
    const { id } = PROFILES[at];
    put(`profile.social.${id}.label`, profiles[j].name);
    put(`profile.social.${id}.handle`, profiles[j].handle);
    put(`profile.social.${id}.note`, profiles[j].note);
  });
  return words;
}

// ---------------------------------------------------------------- writing

function aboutBlocks(t: T): NotionBlock[] {
  const person = personWithWords(t);
  return [
    fieldLine("Job title", person.jobTitle),
    fieldLine("Roles", person.roles.join(", ")),
    p(person.tagline),
    h2(t("profile.ui.short")),
    p(person.description),
    h2(t("profile.ui.facets")),
    ...person.facets.flatMap((facet) => [h3(facet.role), fieldLine("Heading", facet.heading), ...facet.body.map(p), fieldLine("Link", facet.more)]),
    h2(t("profile.ui.questions")),
    ...person.questions.flatMap(({ q, a }) => [h3(q), p(a)]),
    h2(t("profile.ui.elsewhere")),
    ...profilesWithWords(t).map((profile) => li(`${profile.label} (${profile.handle}): ${profile.note}`)),
  ];
}

/** The About page, as ./page-body.ts reads and writes it. */
export const ABOUT_PAGE: OwnPage = { words: aboutWords, blocks: aboutBlocks, slots: ["cv.", "profile."] };
