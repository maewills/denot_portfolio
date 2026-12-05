export interface ProjectProof {
  /** A short figure set large, e.g. "28%" or "12". */
  figure: string;
  /** What the figure counts, read as the rest of the sentence. */
  caption: string;
}

export interface ProjectShot {
  /** Path under /public, e.g. "/work/starboard-desktop.png". */
  src: string;
  alt: string;
  width: number;
  height: number;
  /** A picture from Notion, at the site's media route: drawn as it is served. */
  remote?: boolean;
}

export interface ProjectSite {
  /** Where the work lives, e.g. "https://www.starboardmanifest.com/". */
  url: string;
  /** How the link names it, after "Visit": "starboardmanifest.com". */
  label: string;
}

export interface Project {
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
    | "ghost" | "moon" | "cat" | "pumpkin" | "witch" | "doggo" | "skelington" | "alien"
    | "diver" | "owl" | "squirrel" | "car";
}
