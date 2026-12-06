/**
 * Regenerates src/app/season-tokens.css from the colour tokens used under
 * src/ and the palettes in src/lib/season/tokens/palette.ts.
 *
 *   npm run season:tokens
 *
 * Run it after adding a `--k-…` token or changing a season's palette.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";

import { TOKENS_FILE, buildSeasonTokens, usedTokens } from "../src/lib/season/tokens/tokens-css";

import { run } from "./run";

function main() {
  const root = process.cwd();
  writeFileSync(path.join(root, TOKENS_FILE), buildSeasonTokens(root));
  console.log(`${TOKENS_FILE}: ${usedTokens(root).length} tokens x 4 seasons`);
}

run(main);
