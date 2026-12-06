/**
 * The link-in-bio page (src/app/links): the one address to put in a social
 * profile. The buttons appear in this order; reorder, add or remove lines
 * here. The newest Field Note is added by the page itself.
 *
 * The words are the fallback for Site Copy slots (`links.item.<n>.*`,
 * src/lib/copy/profile.ts): a ticked row in Notion replaces them.
 */
import { ABOUT_PATH, CV_PATH, PERSON, WORK_PATH } from "./person";
import { SPONSOR_PATH } from "./support";

export interface BioLink {
  href: string;
  /** The first button is drawn filled. */
  featured?: boolean;
  /** The newest Field Note, which the page adds itself: marked with a live dot. */
  latest?: boolean;
  label: string;
  note: string;
}

export const BIO_LINKS: BioLink[] = [
  { href: WORK_PATH, featured: true, label: "See my work", note: "Case studies, and the stories behind them" },
  { href: CV_PATH, label: "My CV", note: "Experience, skills and education" },
  { href: ABOUT_PATH, label: "About me", note: "Founder, builder, designer, artist" },
  { href: "https://www.starboardmanifest.com", label: "Starboard Manifest", note: "My daily vision board app" },
  { href: "https://deadgoodclub.com/", label: "The Dead Good Club", note: "AI ethics, media literacy, attention health" },
  { href: "/field-notes", label: "Field Notes", note: "What I’m writing" },
  { href: `mailto:${PERSON.email}`, label: "Say hello", note: PERSON.email },
  { href: SPONSOR_PATH, label: "Sponsor my work", note: "Buy me a coffee, or sponsor a project" },
];
