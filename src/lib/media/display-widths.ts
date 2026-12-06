/**
 * A picture from Notion at the width it is displayed, not the size it was
 * uploaded: the widths the media route makes, and the `<img>` attributes
 * that ask for them. (A picture's own pixel size, measured from its file,
 * is ./measured-size.ts.)
 *
 * An editor drops a 4000-pixel photograph into Notion and the site shows it
 * 56 pixels wide; sent as it is, every reader downloads megabytes to see a
 * thumbnail. So an `<img>` asks the media route for a width
 * (`/media/<token>/<name>?w=640`), the route answers with that many pixels
 * as WebP (./media-resize.ts), and the browser picks from a
 * `srcset`, twice the pixels on a retina screen, so nothing is stretched.
 *
 * Only these widths are ever made. Each is a resize the server pays for and
 * a copy the CDN keeps, so a caller cannot ask for 641, 642, 643…: any other
 * number is rounded up to the next of these.
 *
 * Imports nothing, so a client component and tests load it as it is.
 * Ported from REPO THEM (github.com/maewills/repo-them-cms, lib/media-sizes.ts).
 */
export const MEDIA_WIDTHS = [64, 128, 256, 384, 640, 960, 1280, 1920] as const;

const LARGEST = MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];

/** The width made for one asked for: the next up, the largest at most, and
 *  undefined for what is not a width at all. */
export function mediaWidth(asked: number): number | undefined {
  if (!Number.isFinite(asked) || asked <= 0) return undefined;
  return MEDIA_WIDTHS.find((w) => w >= asked) ?? LARGEST;
}

/** Only the media route resizes: the site's own files (public/) are already
 *  the size they are shown at, and an address with a query is left alone. */
const resizable = (src: string) => src.startsWith("/media/") && !src.includes("?");

/** A media address at a width. Any other address comes back as it is. */
export function sizedMedia(src: string, width: number): string {
  const w = mediaWidth(width);
  return resizable(src) && w ? `${src}?w=${w}` : src;
}

export type PictureProps = {
  src: string;
  srcSet?: string;
  sizes?: string;
  loading: "lazy" | "eager";
  decoding: "async";
  fetchPriority?: "high";
};

/**
 * What an `<img>` needs to load a picture at the size it is shown: spread it
 * on the element.
 *
 * `shown` is the picture's width on the page. A number is a fixed width in
 * CSS pixels (an avatar, a logo): the `srcset` offers that, twice it and
 * three times it. A string is a `sizes` value for a picture whose width
 * follows the page ("(min-width: 768px) 50vw, 100vw"): the `srcset` offers
 * every width.
 *
 * Pictures load when they come near the screen (`loading="lazy"`) unless
 * `eager`, which is for the one picture a page opens on (a note's cover, the
 * index's lead note): that one is fetched with the page and before anything
 * else on it (`fetchpriority="high"`), since it is what a reader is waiting to
 * see. A page has at most one (e2e/field-notes.spec.ts checks every page).
 */
export function pictureProps(src: string, shown: number | string, { eager = false }: { eager?: boolean } = {}): PictureProps {
  const how = eager ? ({ loading: "eager", decoding: "async", fetchPriority: "high" } as const) : ({ loading: "lazy", decoding: "async" } as const);
  if (!resizable(src)) return { src, ...how };
  if (typeof shown === "number") {
    const widths = [...new Set([1, 2, 3].map((density) => mediaWidth(shown * density) ?? LARGEST))];
    return {
      // twice the size shown, for a browser that reads no srcset
      src: sizedMedia(src, shown * 2),
      srcSet: widths.map((w, i) => `${src}?w=${w} ${i + 1}x`).join(", "),
      ...how,
    };
  }
  return {
    src: sizedMedia(src, 1280),
    srcSet: MEDIA_WIDTHS.map((w) => `${src}?w=${w} ${w}w`).join(", "),
    sizes: shown,
    ...how,
  };
}
