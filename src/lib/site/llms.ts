/**
 * /llms.txt: the site in plain text, for AI assistants. It is an emerging
 * convention (llmstxt.org), not a standard every assistant reads, so it only
 * repeats what the pages already say, drawn from the same data.
 */
import { EARLIER, EDUCATION, EXPERIENCE, jobDates } from "./cv";
import { ABOUT_PATH, ART_PATH, CV_PATH, LINKS_PATH, ORGANIZATION, PERSON, PROFILES, QUESTIONS, SITE_URL } from "./person";
import { THEMES, WORK_PATH, studiesIn, workUrl } from "./work";

const link = (label: string, path: string, note?: string) => `- [${label}](${SITE_URL}${path})${note ? `: ${note}` : ""}`;

export function llmsText(notes: { title: string; path: string; description?: string }[] = []): string {
  const lines = [
    `# ${PERSON.name}`,
    "",
    `> ${PERSON.description}`,
    "",
    `Also known as ${PERSON.alternateNames.join(" and ")}. Posts as ${PERSON.handle}. Based in London, United Kingdom. Contact: ${PERSON.email}.`,
    `${ORGANIZATION.name} (${ORGANIZATION.legalName}) is her studio. Its website is ${SITE_URL}.`,
    "",
    "## Pages",
    "",
    link(`About ${PERSON.name}`, ABOUT_PATH, "her official profile"),
    link("CV", CV_PATH, "experience, skills and education"),
    link("Work", WORK_PATH, "her portfolio, by theme"),
    link("Art", ART_PATH, "image-making, dance, World Zombie Day: London, fiction"),
    link("Field Notes", "/field-notes", "her writing"),
    link("Links", LINKS_PATH, "every link in one place"),
    "",
    "## Questions",
    "",
    ...QUESTIONS.flatMap(({ q, a }) => [`### ${q}`, "", a, ""]),
    "## Work",
    "",
    ...THEMES.flatMap((theme) => [
      `### ${theme.title}`,
      "",
      ...studiesIn(theme.id).map((study) => link(study.name, workUrl(study), study.summary)),
      "",
    ]),
    "## Experience",
    "",
    ...EXPERIENCE.map(
      (job) => `- ${job.title}, ${job.organisation}${job.client ? ` (client: ${job.client})` : ""}, ${jobDates(job)}.`,
    ),
    `- ${EARLIER}`,
    "",
    "## Education",
    "",
    ...EDUCATION.map((q) => `- ${q.award}, ${[q.school, q.place].filter(Boolean).join(", ")}.`),
    "",
    "## Profiles",
    "",
    ...PROFILES.map((profile) => `- [${profile.label}](${profile.href})`),
    "",
  ];
  if (notes.length) {
    lines.push("## Field Notes", "", ...notes.map((n) => link(n.title, n.path, n.description)), "");
  }
  return lines.join("\n");
}

