/**
 * The Art page's pictures set in Notion, ready to draw (src/app/art).
 *
 * Each chapter of the page has a row in Notion (Kind = Art), its Slug the
 * chapter's id: `drawings` (Image-making), `dance`, `world-zombie-day`,
 * `fiction`, `youtube` (Midori Note), `music` (Birdie Jung) and `etsy` (The Etsy shop),
 * or a chapter that is in Notion alone (src/lib/pages/new-rows.ts). Its
 * pictures (src/lib/notion/rows.ts, readArtPictures) are:
 *
 *  - in Image-making, her image-making, in place of the drawings the code
 *    holds (DRAWINGS in src/lib/site/art.ts), which show while the row has none;
 *  - in any other chapter, its pictures, in place of the film in its frame
 *    (Midori Note's), the tracks in theirs (Birdie Jung's), or the drawn
 *    plate that stands in until it has some (src/components/art/ArtPlate.tsx).
 *
 * Each has a Desktop Image and, when it should be cut differently for a
 * phone, a Mobile Image (src/components/art/ArtPicture.tsx). Its words come from
 * the row's Text; a picture given no alt text there is described by its
 * caption, or else by the `art.picture.alt` slot.
 *
 * Server only: the addresses are signed, and each picture's size is read
 * from the file (src/lib/media/measured-size.ts), so a landscape and
 * a portrait are each framed as they should be.
 */
import type { ArtPicture } from "@/lib/notion/rows";
import { mediaUrl } from "@/lib/media/media";
import { cachedPixelSize, type PixelSize } from "@/lib/media/measured-size";
import type { MediaRef } from "@/lib/notion/types";

/** One version of a picture: its address on this site and, once read, its size. */
export type ArtImage = { src: string; width?: number; height?: number };

/** A picture set in Notion, as the Art page draws it. */
export type NotionArtPicture = {
  desktop: ArtImage;
  /** the picture as a phone shows it, when it has its own */
  mobile?: ArtImage;
  caption: string;
  alt: string;
  /** whether it is wider than tall, as a wide screen shows it; undefined when its size is not known */
  shape?: "wide" | "tall";
};

const image = (ref: MediaRef, size: PixelSize | null, name: string): ArtImage => ({ src: mediaUrl(ref, name), ...(size ?? {}) });

/**
 * A chapter's pictures set in Notion, in order; none when its row has none.
 * `describe` says what picture `n` is when its words don't.
 */
export async function chapterPictures(artPictures: Record<string, ArtPicture[]>, chapter: string, describe: (n: number) => string): Promise<NotionArtPicture[]> {
  return Promise.all(
    (artPictures[chapter] ?? []).map(async (picture, i) => {
      const [wide, narrow] = await Promise.all([cachedPixelSize(picture.desktop), picture.mobile ? cachedPixelSize(picture.mobile) : null]);
      const name = `${chapter}-${i + 1}`;
      return {
        desktop: image(picture.desktop, wide, name),
        ...(picture.mobile ? { mobile: image(picture.mobile, narrow, `${name}-phone`) } : {}),
        caption: picture.caption,
        // "" is a picture marked as decoration: kept as it is
        alt: picture.alt ?? (picture.caption || describe(i + 1)),
        ...(wide ? { shape: wide.width > wide.height ? ("wide" as const) : ("tall" as const) } : {}),
      };
    }),
  );
}
