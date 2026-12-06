/** The project's own source, as the tests that check it as a whole walk it. */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");

/** A file of the project, by its path from the repository's root. */
export const readSource = (file: string): string => readFileSync(path.join(ROOT, file), "utf8");

/**
 * Every file under `dir` (from the repository's root) whose name matches
 * `pattern`, tests left out, as paths from the root.
 */
export function sourceFiles(dir: string, pattern: RegExp): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(file, pattern);
    return pattern.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [file] : [];
  });
}
