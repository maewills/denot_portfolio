/**
 * The CV, in Megan's own words (src/app/cv). The About page, the structured
 * data and /llms.txt read the same entries.
 *
 * Two rules, both hers:
 *  - Client and employer work is described in words, never figures: no
 *    percentages, scores, head-counts or reach. (Checked by cv.test.ts.)
 *  - Education carries no years. Add a `year` to an entry to show one.
 */
import { CV_PATH, ORGANIZATION_ID, PERSON, personJsonLd, SITE_URL, WEBSITE_ID, breadcrumbJsonLd } from "./person";

export const INTRO: readonly string[] = [
  "I’m Megan Williams, a London-based product, experience, and web designer.",
  "I design digital experiences people can move through: websites, products, learning journeys, and small worlds with a clear point of view.",
  "My work brings together UX design, content systems, learning design, analytics, lifecycle communication, and AI-assisted product building. I’m interested in what helps people understand where they are, know what to do next, and feel that an experience has been made for actual human lives.",
];

export const WHAT_I_DO: readonly string[] = [
  "Product and UX design",
  "Web design and development",
  "Digital experience design",
  "Learning experience design",
  "Service and journey mapping",
  "Design systems and content systems",
  "AI-assisted product development",
  "Responsible AI and media literacy",
  "Lifecycle communication and chatbots",
  "Analytics, experimentation, and drop-off analysis",
  "Enablement, workshops, and communities of practice",
];

export const RANGE =
  "I’m comfortable moving between strategy, research, interaction design, content, visual direction, implementation, and measurement.";

export interface Job {
  title: string;
  organisation: string;
  /** Who the work was for, when it was done through someone else. */
  client?: string;
  from: string;
  /** Left out: to present. */
  to?: string;
  summary: readonly string[];
  /** Her own venture: counts as founding, in structured data. */
  founded?: boolean;
}

export const EXPERIENCE: readonly Job[] = [
  {
    title: "Founder and Director",
    organisation: "The Dead Good Club CIC",
    from: "2026",
    founded: true,
    summary: [
      "I lead the brand, web, product, and experience design for a project focused on AI ethics, media literacy, and attention health.",
    ],
  },
  {
    title: "Founder and Product Designer",
    organisation: "Starboard Manifest",
    from: "2026",
    founded: true,
    summary: ["I designed, built, and shipped an iOS, Android, and web vision-board app independently in six months."],
  },
  {
    title: "Digital Experience Designer and Enablement Lead",
    organisation: "Quadmark",
    client: "Google",
    from: "2021",
    to: "2026",
    summary: [
      "I worked across Waymo, Chromebook, Made by Google, and Google Retail Training.",
      "My work covered digital journeys, learning systems, content, enablement, and communication at global scale.",
    ],
  },
  {
    title: "Digital Product Designer and Transformation Lead",
    organisation: "Digital Strategy Consulting and Digital Training Academy",
    from: "2011",
    to: "2021",
    summary: [
      "I worked with organisations including Mastercard, Unilever, Coca-Cola, Diageo, and PwC, on learning and transformation programmes that ran internationally.",
    ],
  },
  {
    title: "CRM and Digital Experience Manager",
    organisation: "Children’s Musical Theater",
    from: "2007",
    to: "2011",
    summary: ["I managed the subscriber email programme, and grew both engagement and revenue."],
  },
];

export const EARLIER =
  "Earlier in my career, I worked as a ballet dancer, dance teacher, and Assistant Director of a modern dance company.";

export const SKILLS: readonly { area: string; detail: string }[] = [
  {
    area: "Product and UX design",
    detail: "User research, journey mapping, usability testing, design systems, Figma, and inclusive UX.",
  },
  {
    area: "Learning and enablement",
    detail:
      "Instructional design, LMS platforms including Exceed and Cornerstone, workshops, train-the-trainer programmes, and communities of practice.",
  },
  {
    area: "Analytics and experimentation",
    detail: "GA4, Looker Studio, PostHog, event taxonomy, A/B testing, and drop-off analysis.",
  },
  {
    area: "AI-assisted product building",
    detail: "Claude, Claude Code, Hermes, agentic workflows, human-in-the-loop design, responsible AI, and AI ethics.",
  },
  {
    area: "Web and product development",
    detail: "Next.js, React, TypeScript, HTML, CSS, Notion, and shipping products for iOS, Android, and web.",
  },
  {
    area: "Lifecycle and marketing technology",
    detail:
      "Tone of voice, dialogue design, chatbots, HTML email design, communication strategy, lifecycle email, Mailchimp, OneSignal, and Brevo.",
  },
];

export interface Qualification {
  award: string;
  school: string;
  place?: string;
  year?: string;
}

export const EDUCATION: readonly Qualification[] = [
  { award: "MSc Digital Marketing", school: "London School of Business and Finance" },
  { award: "Professional Development: Designing for the Internet", school: "UAL: Central Saint Martins" },
  { award: "BFA Dance", school: "Cornish College of the Arts", place: "Seattle" },
];

export const CLOSING = {
  heading: "Let’s make something people want to move through",
  body: "If you’re working on a digital product, learning experience, website, AI-assisted tool, or communication system, I’m interested in the details that make it useful, legible, and worth returning to.",
};

export const jobDates = (job: Pick<Job, "from" | "to">) => `${job.from} to ${job.to ?? "present"}`;

/** The CV page: the same person, with her employers and education attached. */
export function cvJsonLd() {
  const url = `${SITE_URL}${CV_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "ProfilePage",
      "@id": `${url}#cv`,
      url,
      name: `CV — ${PERSON.name}`,
      description: `The CV of ${PERSON.name}, ${PERSON.jobTitle.toLowerCase()} in London.`,
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: {
        "@context": "https://schema.org",
        ...personJsonLd({
          worksFor: [
            { "@id": ORGANIZATION_ID },
            ...EXPERIENCE.filter((job) => !job.to).map((job) => ({ "@type": "Organization", name: job.organisation })),
          ],
          hasOccupation: EXPERIENCE.map((job) => ({
            "@type": "Role",
            roleName: job.title,
            startDate: job.from,
            ...(job.to ? { endDate: job.to } : {}),
            hasOccupation: { "@type": "Occupation", name: job.title },
            memberOf: { "@type": "Organization", name: job.organisation },
          })),
          alumniOf: EDUCATION.map((q) => ({ "@type": "CollegeOrUniversity", name: q.school })),
          hasCredential: EDUCATION.map((q) => ({
            "@type": "EducationalOccupationalCredential",
            name: q.award,
            recognizedBy: { "@type": "CollegeOrUniversity", name: q.school },
          })),
        }),
      },
    },
    breadcrumbJsonLd([{ name: "CV", path: CV_PATH }]),
  ];
}
