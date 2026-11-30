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
}

export interface Project {
  id: string;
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
  /** Layout of the drawn stand-in used until real screenshots are added. */
  shotStyle: "board" | "badges" | "reader" | "shop";
  /** Real screenshots. When absent, a drawn stand-in is shown in the same frame. */
  shots?: { desktop?: ProjectShot; phone?: ProjectShot };
  illustration: "ghost" | "moon" | "cat" | "pumpkin" | "witch" | "doggo" | "skelington" | "alien";
}
