/**
 * The CV, in Megan's own words (src/app/cv). The About page, the structured
 * data and /llms.txt read the same entries.
 *
 * Every word is the fallback for a Site Copy slot (`cv.*`,
 * src/lib/copy/profile.ts): a ticked row in Notion replaces it.
 *
 * Two rules, both hers:
 *  - Client and employer work is described in words, never figures: no
 *    percentages, scores, head-counts or reach. (Checked by site.test.ts.)
 *  - Education carries no years.
 */
export interface Job {
  title: string;
  organisation: string;
  /** Who the work was for, when it was done through someone else. */
  client?: string;
  from: string;
  /** A year, or "present". */
  to: string;
  summary: string[];
  /** Her own venture: not an employer or a client. */
  founded?: boolean;
}

export interface Skill {
  area: string;
  detail: string;
}

export interface Qualification {
  award: string;
  school: string;
  place?: string;
}

export const CV = {
  intro: [
    "I’m Megan Williams, a London-based product, experience, and web designer.",
    "I design digital experiences people can move through: websites, products, learning journeys, and small worlds with a clear point of view.",
    "My work brings together UX design, content systems, learning design, analytics, lifecycle communication, and AI-assisted product building. I’m interested in what helps people understand where they are, know what to do next, and feel that an experience has been made for actual human lives.",
  ],
  whatIDo: [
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
  ],
  range: "I’m comfortable moving between strategy, research, interaction design, content, visual direction, implementation, and measurement.",
  experience: [
    {
      title: "Founder and Director",
      organisation: "The Dead Good Club CIC",
      from: "2026",
      to: "present",
      founded: true,
      summary: [
        "I lead the brand, web, product, and experience design for a project focused on AI ethics, media literacy, and attention health.",
      ],
    },
    {
      title: "Founder and Product Designer",
      organisation: "Starboard Manifest",
      from: "2026",
      to: "present",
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
  ] satisfies Job[] as Job[],
  earlier: "Earlier in my career, I worked as a ballet dancer, dance teacher, and Assistant Director of a modern dance company.",
  skills: [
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
  ] satisfies Skill[] as Skill[],
  education: [
    { award: "MSc Digital Marketing", school: "London School of Business and Finance" },
    { award: "Professional Development: Designing for the Internet", school: "UAL: Central Saint Martins" },
    { award: "BFA Dance", school: "Cornish College of the Arts", place: "Seattle" },
  ] satisfies Qualification[] as Qualification[],
  closing: {
    heading: "Let’s make something people want to move through",
    body: "If you’re working on a digital product, learning experience, website, AI-assisted tool, or communication system, I’m interested in the details that make it useful, legible, and worth returning to.",
  },
};

export type CvWords = typeof CV;
