/**
 * Who she is, as Site Copy slots (`profile.*`): her bio, roles, the four
 * facets, the questions and her profiles, on the About page and everywhere
 * else. The data file is src/lib/site/person.ts; what the pages about Megan
 * share is ./entry-words.ts.
 */
import { PERSON, PROFILES, type PersonWords, type Profile } from "@/lib/site/person";
import { slotPath } from "./reader";
import { each, entries, fields, read, readWords, writeList, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const PERSON_FIELDS = fields(["description", "tagline", "jobTitle", "knowsAbout"]);
const FACET_FIELDS = fields(["role", "heading", "more"]);
const QUESTION_FIELDS = fields(["q", "a"]);
const SOCIAL_FIELDS = fields(["label", "handle", "note"]);

/*
 * Each entry's slot keys, spelled once: the defaults, the readers and a
 * Page row's body (src/lib/pages) all build a key with these, so a field's
 * name cannot drift between writing the code's words and reading Notion's.
 * A list's key (a facet's `body`) is its items' key without their number.
 */
const personKey = (field: FieldOf<typeof PERSON_FIELDS>) => slotPath("profile", field);
export const facetKey = (n: number, field: FieldOf<typeof FACET_FIELDS> | "body") => slotPath("profile", "facet", n, field);
export const questionKey = (n: number, field: FieldOf<typeof QUESTION_FIELDS>) => slotPath("profile", "question", n, field);
export const socialKey = (id: string, field: FieldOf<typeof SOCIAL_FIELDS>) => slotPath("profile", "social", id, field);

/** Who she is (src/lib/site/person.ts), the code's words, into `out`. */
export function writeProfileDefaults(out: PageWordsOut): void {
  writeWords(out, PERSON_FIELDS, personKey, PERSON);
  writeList(out, slotPath("profile", "role"), PERSON.roles);
  PERSON.facets.forEach((facet, i) => {
    writeWords(out, FACET_FIELDS, (field) => facetKey(i + 1, field), facet);
    writeList(out, facetKey(i + 1, "body"), facet.body);
  });
  PERSON.questions.forEach((question, i) => writeWords(out, QUESTION_FIELDS, (field) => questionKey(i + 1, field), question));
  for (const profile of PROFILES) writeWords(out, SOCIAL_FIELDS, (field) => socialKey(profile.id, field), profile);
}

/** Who she is, with her words from `t`. */
export function personWithWords(t: Read): PersonWords {
  return {
    ...readWords(PERSON_FIELDS, (field) => t(personKey(field))),
    roles: each(t, slotPath("profile", "role"), PERSON.roles),
    facets: PERSON.facets.map((facet, i) => ({
      ...facet,
      ...readWords(FACET_FIELDS, (field) => t(facetKey(i + 1, field))),
      body: each(t, facetKey(i + 1, "body"), facet.body),
    })),
    // a question with no words is left out: a Page row's body that has fewer blanks the rest
    questions: entries(t, PERSON.questions.length, (n) => questionKey(n, "q"))
      .map((n) => readWords(QUESTION_FIELDS, (field) => read(t, questionKey(n, field))))
      .filter((question) => question.q),
  };
}

/** Her profiles, with their words from `t`. */
export function profilesWithWords(t: Read): Profile[] {
  return PROFILES.map((profile) => ({ ...profile, ...readWords(SOCIAL_FIELDS, (field) => t(socialKey(profile.id, field))) }));
}
