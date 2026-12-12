/**
 * The one way the scripts here are run: `npm run <name>` calls this with the
 * script's name, then the arguments it was given. Each script only exports
 * its `main`, so importing one (as its tests do) runs nothing.
 */
import { fail, run } from "./run";

/** The scripts that can be run, by the name package.json gives this file. */
const SCRIPTS = {
  brand: () => import("./brand"),
  frames: () => import("./frames"),
  "notion-page-body": () => import("./notion-page-body"),
  "notion-seed-copy": () => import("./notion-seed-copy"),
  pictures: () => import("./pictures"),
  "readme-images": () => import("./readme-images"),
  "season-lights": () => import("./season-lights"),
  "season-tokens": () => import("./season-tokens"),
} satisfies Record<string, () => Promise<{ main: () => Promise<void> | void }>>;

const isScript = (name: string | undefined): name is keyof typeof SCRIPTS => !!name && Object.hasOwn(SCRIPTS, name);

/** Runs the script named first in `argv`, with the rest as its own arguments. */
export function runScript(argv: string[]): void {
  const [node, bin, name, ...rest] = argv;
  if (!isScript(name)) fail(`No script called "${name ?? ""}". The scripts: ${Object.keys(SCRIPTS).join(", ")}.`);
  // each script reads its arguments from process.argv, after the first two
  process.argv = [node, bin, ...rest];
  run(async () => (await SCRIPTS[name]()).main());
}

// vitest sets VITEST; vite-node, which package.json runs this with, does not
if (!process.env.VITEST) runScript(process.argv);
