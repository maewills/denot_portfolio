export type ProjectProof = {
  /** A short figure set large, e.g. "28%" or "12". */
  figure: string;
  /** What the figure counts, read as the rest of the sentence. */
  caption: string;
};

/**
 * A product shot: a file in /public with its size, e.g.
 * "/work/starboard-desktop.png"; or a picture from Notion (`remote`), at a
 * /media address, which has no size the page knows and is drawn as served.
 */
export type ProjectShot =
  | { src: string; alt: string; width: number; height: number; remote?: false }
  | { src: string; alt: string; remote: true };

export type ProjectSite = {
  /** Where the work lives, e.g. "https://www.starboardmanifest.com/". */
  url: string;
  /** How the link names it, after "Visit": "starboardmanifest.com". */
  label: string;
  /** The `@id` the site gives the work in its own structured data, when it
   *  has one: the case study's structured data names the work by it
   *  (studyJsonLd), and leaves describing it to that site. Check the live
   *  site before setting it, and change it if the site changes its own. */
  graphId?: string;
};

export type Project = {
  id: string;
  /** Kept in the file but off the site: no book page, no case study, no
   *  sitemap entry, no Site Copy slots. */
  hidden?: boolean;
  name: string;
  tagline: string;
  /** One sentence: who it is for and what changes. Set large in the book. */
  hook: string;
  description: string;
  year: string;
  role: string;
  stack: string[];
  problem: string;
  approach: string;
  /** The calls that shaped the work, each with its reason. */
  decisions: string[];
  proof: ProjectProof;
  outcomes: string[];
  fieldNotes: string[];
  /** What is unfinished, or what comes next. */
  next: string;
  /** Which screen the product shot shows, e.g. "the reader view". */
  shotCaption: string;
  /** The live work. With one, the book and the case study link out to it. */
  site?: ProjectSite;
  /** Real screenshots. Without them the frames say "Coming soon". */
  shots?: { desktop?: ProjectShot; phone?: ProjectShot };
  illustration:
    | "ghost" | "pumpkin" | "witch" | "doggo" | "skelington" | "alien"
    | "diver" | "owl" | "squirrel" | "car";
};
