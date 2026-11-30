/**
 * The four case studies in the home page's book. They are drawn from the
 * portfolio (src/lib/site/work.ts), so the book, the Work pages and the CV
 * always say the same thing. To change the book's contents or order, edit
 * BOOK_ORDER there.
 */
import { bookProjects } from "@/lib/site/work";
import type { Project } from "@/types";

export const projects: Project[] = bookProjects();
