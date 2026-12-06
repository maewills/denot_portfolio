/**
 * Regenerates src/app/season-lights.css, the keyframes winter's Christmas
 * lights blink by, from the program in src/lib/season/scene/lights.ts.
 *
 *   npm run season:lights
 *
 * Run it after changing LIGHT_PROGRAM, CIRCUITS or FILAMENT.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";

import { CIRCUITS, LIGHTS_FILE, LIGHT_CYCLE, LIGHT_PROGRAM, buildLightsCss } from "../src/lib/season/scene/lights";

import { run } from "./run";

function main() {
  writeFileSync(path.join(process.cwd(), LIGHTS_FILE), buildLightsCss());
  console.log(`${LIGHTS_FILE}: ${CIRCUITS} circuits, ${LIGHT_PROGRAM.length} steps, ${LIGHT_CYCLE}s round`);
}

run(main);
