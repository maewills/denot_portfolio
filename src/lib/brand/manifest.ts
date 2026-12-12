/**
 * What each picture the stamp is drawn into was made from: a hash of its
 * drawing at each size it holds. `npm run brand` writes it (manifest.json);
 * brand.test.ts draws every file again and fails when the stamp has moved on
 * from one. SVG files need no note: the test reads them whole.
 */
import type { BrandFile } from "./files";
import { sourceHash } from "./stamp";

/** From the repo's root. */
export const MANIFEST_PATH = "src/lib/brand/manifest.json";

/** Each picture's path, and what it was drawn from. */
export type Manifest = Record<string, string>;

/** A picture's drawing at each size it holds, as one short hash (a JPEG's with its quality). */
export function drawnFrom(file: BrandFile): string {
  const sizes = file.kind === "png" ? [file.size] : file.kind === "ico" ? file.sizes : file.kind === "jpg" ? [file.width] : [];
  const drawing = sizes.map((size) => `${size}\n${file.svg(size)}`).join("\n");
  return sourceHash(file.kind === "jpg" ? `quality ${file.quality}\n${drawing}` : drawing);
}
