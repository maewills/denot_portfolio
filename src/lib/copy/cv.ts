/**
 * The CV as Site Copy slots (`cv.*`): its opening, jobs, skills,
 * qualifications, closing and selected work. The data file is
 * src/lib/site/cv.ts (and CV_WORK, src/lib/site/portfolio.ts).
 */
import { CV, type CvWords } from "@/lib/site/cv";
import { CV_WORK } from "@/lib/site/portfolio";
import { itemsOf, slotPath } from "./reader";
import { each, entries, fields, read, readWords, writeList, writeWords, type FieldOf, type PageWordsOut, type Read } from "./entry-words";

const CV_FIELDS = fields(["range", "earlier"]);
const JOB_FIELDS = fields(["title", "organisation", "client", "from", "to"], ["client"]);
const SKILL_FIELDS = fields(["area", "detail"]);
const EDUCATION_FIELDS = fields(["award", "school", "place"], ["place"]);
const CLOSING_FIELDS = fields(["heading", "body"]);
const CV_WORK_FIELDS = fields(["name", "summary"]);

/* Each entry's slot keys, spelled once (./entry-words.ts). A job's `summary` is its items' key without their number. */
const cvKey = (field: FieldOf<typeof CV_FIELDS>) => slotPath("cv", field);
export const jobKey = (n: number, field: FieldOf<typeof JOB_FIELDS> | "summary") => slotPath("cv", "job", n, field);
export const skillKey = (n: number, field: FieldOf<typeof SKILL_FIELDS>) => slotPath("cv", "skill", n, field);
export const educationKey = (n: number, field: FieldOf<typeof EDUCATION_FIELDS>) => slotPath("cv", "education", n, field);
const closingKey = (field: FieldOf<typeof CLOSING_FIELDS>) => slotPath("cv", "closing", field);
export const cvWorkKey = (n: number, field: FieldOf<typeof CV_WORK_FIELDS>) => slotPath("cv", "work", n, field);

/** The CV (src/lib/site/cv.ts), the code's words, into `out`. */
export function writeCvDefaults(out: PageWordsOut): void {
  writeList(out, slotPath("cv", "intro"), CV.intro);
  writeList(out, slotPath("cv", "do"), CV.whatIDo);
  writeWords(out, CV_FIELDS, cvKey, CV);
  CV.experience.forEach((job, i) => {
    writeWords(out, JOB_FIELDS, (field) => jobKey(i + 1, field), job);
    writeList(out, jobKey(i + 1, "summary"), job.summary);
  });
  CV.skills.forEach((skill, i) => writeWords(out, SKILL_FIELDS, (field) => skillKey(i + 1, field), skill));
  CV.education.forEach((q, i) => writeWords(out, EDUCATION_FIELDS, (field) => educationKey(i + 1, field), q));
  writeWords(out, CLOSING_FIELDS, closingKey, CV.closing);
  CV_WORK.forEach((work, i) => writeWords(out, CV_WORK_FIELDS, (field) => cvWorkKey(i + 1, field), work));
}

/**
 * The CV, with its words from `t`. Its jobs, skills and qualifications are as
 * many as the reader has (a Page row's body can add or remove them,
 * src/lib/pages/page-words.ts); one whose title, area or award is blank is
 * left out whole, and a job or a qualification shows a client or a place only
 * when it has one.
 */
export function cvWithWords(t: Read): CvWords {
  return {
    intro: each(t, slotPath("cv", "intro"), CV.intro),
    whatIDo: each(t, slotPath("cv", "do"), CV.whatIDo),
    ...readWords(CV_FIELDS, (field) => t(cvKey(field))),
    experience: entries(t, CV.experience.length, (n) => jobKey(n, "title")).flatMap((n) => {
      const job = readWords(JOB_FIELDS, (field) => read(t, jobKey(n, field)));
      if (!job.title) return [];
      return [
        {
          ...job,
          summary: itemsOf(t, jobKey(n, "summary"), CV.experience[n - 1]?.summary.length ?? 0),
          // her own venture, as the code's job at this place in the list is
          ...(CV.experience[n - 1]?.founded ? { founded: true } : {}),
        },
      ];
    }),
    skills: entries(t, CV.skills.length, (n) => skillKey(n, "area"))
      .map((n) => readWords(SKILL_FIELDS, (field) => read(t, skillKey(n, field))))
      .filter((skill) => skill.area),
    education: entries(t, CV.education.length, (n) => educationKey(n, "award"))
      .map((n) => readWords(EDUCATION_FIELDS, (field) => read(t, educationKey(n, field))))
      .filter((q) => q.award),
    closing: readWords(CLOSING_FIELDS, (field) => t(closingKey(field))),
  };
}

/** The CV's opening paragraphs as the CV and About pages show them: from the
 *  second on, as they always have; a single paragraph is shown as it is. */
export const introShown = (intro: readonly string[]): string[] => (intro.length > 1 ? intro.slice(1) : [...intro]);

/** The CV's "Selected work", with its words from `t`. */
export function cvWorkWithWords(t: Read) {
  return CV_WORK.map((work, i) => ({ ...work, ...readWords(CV_WORK_FIELDS, (field) => t(cvWorkKey(i + 1, field))) }));
}
