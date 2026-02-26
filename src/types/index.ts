export interface Project {
  id: string;
  name: string;
  tagline: string;
  description: string;
  year: string;
  role: string;
  stack: string[];
  problem: string;
  approach: string;
  outcomes: string[];
  fieldNotes: string[];
  illustration: "ghost" | "moon" | "cat" | "pumpkin" | "witch" | "doggo" | "skelington" | "alien";
}
