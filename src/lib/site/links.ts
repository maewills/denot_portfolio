/**
 * The link-in-bio page (src/app/links): the one address to put in a social
 * profile. The buttons appear in this order; reorder, add or remove lines
 * here. The newest Field Note is added by the page itself.
 */
import { ABOUT_PATH, CV_PATH, PERSON } from "./person";
import { WORK_PATH } from "./work";

export interface BioLink {
  label: string;
  note?: string;
  href: string;
  /** The first button is drawn filled. */
  featured?: boolean;
}

export const BIO_LINKS: readonly BioLink[] = [
  { label: "See my work", note: "Nine projects, with the stories behind them", href: WORK_PATH, featured: true },
  { label: "My CV", note: "Experience, skills and education", href: CV_PATH },
  { label: "About me", note: "Founder, builder, designer, artist", href: ABOUT_PATH },
  { label: "Starboard", note: "My vision-board and ritual app", href: "https://www.starboardmanifest.com" },
  { label: "The Dead Good Club", note: "AI ethics, media literacy, attention health", href: "/work/the-dead-good-club" },
  { label: "Field Notes", note: "What I’m writing", href: "/field-notes" },
  { label: "Say hello", note: PERSON.email, href: `mailto:${PERSON.email}` },
];
