/**
 * Every file the stamp is drawn into (docs/brand.md): the logo, in public/brand
 * for anyone to download, the site's icons, and the repo's card. `npm run
 * brand` writes them; brand.test.ts checks each still matches what it is
 * drawn from.
 */
import { CARD, cardSvg } from "./card";
import { HOME_SCREEN_ICONS, ICON_FILL, MASKABLE_FILL, PAPER } from "./icons";
import { markSvg, stampSvg } from "./stamp";

export type BrandFile = {
  /** From the repo's root. */
  path: string;
  /** What it is for, in docs/brand.md's words. */
  use: string;
  /** Its drawing, at `size` pixels across when a picture is made from it. */
  svg: (size?: number) => string;
} & (
  | { kind: "svg" }
  | { kind: "png"; size: number }
  /** A favicon .ico, holding the mark at each of these sizes. */
  | { kind: "ico"; sizes: number[] }
  /** A painted picture, too large as a lossless PNG for where it goes: a JPEG at this quality, colour kept at full detail. */
  | { kind: "jpg"; width: number; height: number; quality: number }
);

/** On a phone's home screen the stamp sits on paper, with a margin round it. */
const onPaper = (fill: number) => (size?: number) => stampSvg({ ground: PAPER, fill, size });

export const BRAND_FILES: BrandFile[] = [
  // The logo
  { path: "public/brand/denot-stamp.svg", use: "The logo, in clean lines: for print and anywhere it is drawn large", kind: "svg", svg: () => stampSvg() },
  { path: "public/brand/denot-stamp-inked.svg", use: "The logo pressed in rubber-stamp ink, as on the site", kind: "svg", svg: () => stampSvg({ inked: true }) },
  { path: "public/brand/denot-stamp-reversed.svg", use: "The logo in paper, for dark grounds", kind: "svg", svg: () => stampSvg({ ink: PAPER }) },
  { path: "public/brand/denot-stamp.png", use: "The clean logo, 4096 pixels, transparent", kind: "png", size: 4096, svg: (size) => stampSvg({ size }) },
  { path: "public/brand/denot-stamp-inked.png", use: "The inked logo, 4096 pixels, transparent", kind: "png", size: 4096, svg: (size) => stampSvg({ inked: true, size }) },
  { path: "public/brand/denot-stamp-reversed.png", use: "The paper logo, 4096 pixels, transparent", kind: "png", size: 4096, svg: (size) => stampSvg({ ink: PAPER, size }) },
  { path: "public/brand/denot-stamp-avatar.png", use: "A profile picture: the inked stamp on paper, inside the circle avatars are cut to", kind: "png", size: 1024, svg: (size) => stampSvg({ inked: true, ground: PAPER, fill: 0.86, size }) },
  // The site's icons
  { path: "src/app/icon.svg", use: "The favicon, in browsers that take SVG: the mark", kind: "svg", svg: () => markSvg() },
  { path: "src/app/favicon.ico", use: "The favicon everywhere else: the mark at 16, 32 and 48 pixels", kind: "ico", sizes: [16, 32, 48], svg: (size) => markSvg({ size }) },
  { path: "src/app/apple-icon.png", use: "The icon on an iPhone or iPad home screen", kind: "png", size: 180, svg: onPaper(ICON_FILL) },
  // Android home screens and installed sites (src/app/manifest.ts)
  ...HOME_SCREEN_ICONS.map(({ src, size, purpose }): BrandFile => ({
    path: `public${src}`,
    use: purpose === "maskable" ? `The home-screen icon, ${size} pixels, for phones that cut icons to a shape of their own` : `The home-screen icon, ${size} pixels`,
    kind: "png",
    size,
    svg: onPaper(purpose === "maskable" ? MASKABLE_FILL : ICON_FILL),
  })),
  // The repo's card: what GitHub shows when the repository is shared (src/lib/brand/card.ts)
  { path: "public/brand/denot-social-preview.jpg", use: "The repo's card, for GitHub's social preview: the home page's first screen, in autumn", kind: "jpg", width: CARD.width, height: CARD.height, quality: 90, svg: (size) => cardSvg(size) },
];

/** Where a file in public/ is served from. */
export function servedAt(file: BrandFile): string {
  if (!file.path.startsWith("public/")) throw new Error(`${file.path} is not in public/`);
  return file.path.slice("public".length);
}

/** The brand file at this path. */
export function brandFile(path: string): BrandFile {
  const file = BRAND_FILES.find((f) => f.path === path);
  if (!file) throw new Error(`No brand file at ${path}`);
  return file;
}
