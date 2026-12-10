/**
 * The CV's Page row: its body read as the CV's words, and written back.
 * It has a reader of its own (./page-own.ts); ./page-body.ts says how
 * every Page row's body reads.
 */
import { CV_WORK } from "@/lib/site/portfolio";
import { cvWithWords, cvWorkKey, cvWorkWithWords, educationKey, jobKey, skillKey } from "@/lib/copy/profile";
import type { SiteCopy } from "@/lib/copy/slots";
import { slotPath } from "@/lib/copy/reader";
import type { T } from "@/lib/copy/words";
import { h2, h3, li, p, type NewBlock } from "./body-blocks";
import { pageWordsCollector, linesOf, matchByName, namesOf, paragraphs, type PageBody, type PageLine, type PageWords, type Said } from "./page-lines";
import { fieldSet, labelLine, splitLabel } from "./field-lines";
import { sortSections, type OwnPage, type OwnPart } from "./page-own";
import { headingKey } from "@/lib/text-key";

type CvPart = "profile" | "what" | "work" | "experience" | "skills" | "education";

const CV_PARTS: OwnPart<CvPart>[] = [
  { part: "profile", slot: "cv.ui.heading.profile", also: ["Profile", "Intro", "Introduction", "About me"] },
  { part: "what", slot: "cv.ui.heading.what", also: ["What I do", "What I can do", "Services"] },
  { part: "work", slot: "cv.ui.heading.work", also: ["Selected work", "Work", "Projects"] },
  { part: "experience", slot: "cv.ui.heading.experience", also: ["Experience", "Work experience", "Career", "Employment"] },
  { part: "skills", slot: "cv.ui.heading.skills", also: ["Skills and tools", "Skills", "Tools", "Skills & tools"] },
  { part: "education", slot: "cv.ui.heading.education", also: ["Education", "Qualifications"] },
];

/** A job's fields, by the labels a body may give them. */
const JOB_FIELDS = fieldSet({
  organisation: ["Organisation", "Organization", "Company", "Employer"],
  client: ["Client"],
  dates: ["Dates", "Years"],
});

/** A qualification's fields. */
const SCHOOL_FIELDS = fieldSet({
  school: ["School", "University", "College"],
  place: ["Place", "Where"],
});

/** The names of the Experience entry that holds the line about her earlier
 *  career; the first is the one it is written with. */
const EARLIER_NAMES = ["Earlier", "Earlier in my career", "Earlier career", "Before that"] as const;
const EARLIER = new Set(EARLIER_NAMES.map(headingKey));

/** How a Dates line may join its two years, tried in turn. */
const DATES = [/^(.+?)\s+(?:to|until|till)\s+(.+)$/i, /^(.+?)\s*\u2013\s*(.+)$/, /^(.+?)\s*,\s*(.+)$/, /^(.+?)\s+-\s+(.+)$/, /^(.*\d)-(\S.*)$/];

/** A Dates line's two ends: "2021 to 2026", "2021–2026", "2026 to present".
 *  One alone is when it began. (A spaced en dash or an em dash has already
 *  become a comma, src/lib/notion/dashes.ts.) */
export function datesOf(value: string): { from?: string; to?: string } {
  for (const pattern of DATES) {
    const at = pattern.exec(value);
    if (at) return { from: at[1].trim(), to: at[2].trim() };
  }
  return value.trim() ? { from: value.trim() } : {};
}

/**
 * A CV body's slots. It reads as the CV does:
 *
 *  - the opening words, and the lines under Profile: `cv.intro.*`;
 *  - What I do: its list items are `cv.do.*`, a paragraph is `cv.range`;
 *  - Selected work: each Heading 3 a piece of work's name, its lines its summary;
 *  - Experience: each Heading 3 a job's title, with `Organisation:`, `Client:`
 *    and `Dates:` lines, its other lines the job's; an entry called Earlier
 *    (or Earlier in my career) holds `cv.earlier`. The body's jobs are the CV's
 *    whole list, in order: more or fewer than the code's;
 *  - Skills and tools: each line `Area: detail`, the whole list;
 *  - Education: each Heading 3 an award, with `School:` and `Place:` lines, the whole list;
 *  - and the closing: a last heading the CV does not know, after its own
 *    parts, is the closing's heading (`cv.closing.heading`), its lines the
 *    closing's words.
 */
function cvWords(body: PageBody, copy: SiteCopy): PageWords {
  const { words, put, set, count, list } = pageWordsCollector();
  const { known, closing } = sortSections(body, CV_PARTS, copy);

  list(slotPath("cv", "intro"), [...linesOf(body.opening), ...linesOf(known.profile)]);

  const what = linesOf(known.what);
  const range = what.filter((line) => !line.item);
  list(slotPath("cv", "do"), what.filter((line) => line.item));
  put("cv.range", paragraphs(range), range);

  const works = known.work?.entries ?? [];
  matchByName(
    works.map((work) => work.name),
    CV_WORK.map((_, i) => namesOf(copy, cvWorkKey(i + 1, "name"))),
  ).forEach((at, j) => {
    if (at === undefined) return;
    put(cvWorkKey(at + 1, "name"), works[j].name, works[j]);
    put(cvWorkKey(at + 1, "summary"), paragraphs(works[j].lines), works[j].lines);
  });

  const experience = known.experience?.entries ?? [];
  const earlier = experience.filter((entry) => EARLIER.has(headingKey(entry.name))).flatMap((entry) => entry.lines);
  put("cv.earlier", paragraphs(earlier), earlier);
  const jobs = experience.filter((entry) => entry.name && !EARLIER.has(headingKey(entry.name)));
  jobs.forEach((job, i) => {
    const k = (field: Parameters<typeof jobKey>[1]) => jobKey(i + 1, field);
    put(k("title"), job.name, job);
    let client: PageLine | undefined;
    const lines: Said[] = [];
    for (const line of job.lines) {
      const field = JOB_FIELDS.read(line.text);
      if (!field) lines.push(line);
      else if (field[0] === "organisation") put(k("organisation"), field[1], line);
      else if (field[0] === "client") client = { ...line, text: field[1] };
      else {
        const { from, to } = datesOf(field[1]);
        put(k("from"), from, line);
        put(k("to"), to, line);
      }
    }
    // a job names a client only when the body says so: the code's client for
    // this place in the list may be another job's
    set(k("client"), client?.text ?? "", client ?? [job, ...job.lines]);
    list(k("summary"), lines);
  });
  count(slotPath("cv", "job"), jobs.length, jobs.flatMap((job) => [job, ...job.lines]));

  const skills = linesOf(known.skills);
  skills.forEach((line, i) => {
    const [area, detail] = splitLabel(line.text);
    put(skillKey(i + 1, "area"), area, line);
    put(skillKey(i + 1, "detail"), detail, line);
  });
  count(slotPath("cv", "skill"), skills.length, skills);

  const education = (known.education?.entries ?? []).filter((entry) => entry.name);
  education.forEach((entry, i) => {
    const k = (field: Parameters<typeof educationKey>[1]) => educationKey(i + 1, field);
    put(k("award"), entry.name, entry);
    let place: PageLine | undefined;
    for (const line of entry.lines) {
      const field = SCHOOL_FIELDS.read(line.text);
      if (field?.[0] === "school") put(k("school"), field[1], line);
      else if (field?.[0] === "place") place = { ...line, text: field[1] };
    }
    // as a client: the place only this qualification names
    set(k("place"), place?.text ?? "", place ?? [entry, ...entry.lines]);
  });
  count(slotPath("cv", "education"), education.length, education.flatMap((entry) => [entry, ...entry.lines]));

  if (closing) {
    put("cv.closing.heading", closing.name, closing);
    put("cv.closing.body", paragraphs(closing.lines), closing.lines);
  }
  return words;
}

// ---------------------------------------------------------------- writing

function cvBlocks(t: T): NewBlock[] {
  const cv = cvWithWords(t);
  return [
    h2(t("cv.ui.heading.profile")),
    ...cv.intro.map(p),
    h2(t("cv.ui.heading.what")),
    ...cv.whatIDo.map(li),
    p(cv.range),
    h2(t("cv.ui.heading.work")),
    ...cvWorkWithWords(t).flatMap((work) => [h3(work.name), p(work.summary)]),
    h2(t("cv.ui.heading.experience")),
    ...cv.experience.flatMap((job) => [
      h3(job.title),
      ...(job.organisation ? [JOB_FIELDS.line("organisation", job.organisation)] : []),
      ...(job.client ? [JOB_FIELDS.line("client", job.client)] : []),
      JOB_FIELDS.line("dates", [job.from, job.to].filter(Boolean).join(" to ")),
      ...job.summary.map(p),
    ]),
    h3(EARLIER_NAMES[0]),
    p(cv.earlier),
    h2(t("cv.ui.heading.skills")),
    ...cv.skills.map((skill) => li(labelLine(skill.area, skill.detail))),
    h2(t("cv.ui.heading.education")),
    ...cv.education.flatMap((q) => [h3(q.award), SCHOOL_FIELDS.line("school", q.school), ...(q.place ? [SCHOOL_FIELDS.line("place", q.place)] : [])]),
    h2(cv.closing.heading),
    p(cv.closing.body),
  ];
}

/** The CV, as ./page-body.ts reads and writes it. */
export const CV_PAGE: OwnPage = { words: cvWords, blocks: cvBlocks, slots: ["cv.", "profile."] };
