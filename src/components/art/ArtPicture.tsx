import { pictureProps } from "@/lib/media/display-widths";
import type { NotionArtPicture } from "@/lib/content/art-pictures";

/** The screens a picture's Mobile Image is shown on: a phone's, as the
 *  site's own layout counts them (below 768 pixels). */
export const PHONE_SCREENS = "(max-width: 767px)";

/**
 * A picture on the Art page that was set in Notion: its Desktop Image, and on
 * a phone its Mobile Image when it has one (the same picture, cut for a
 * narrow screen). Each comes through the media route at the width it is
 * shown, and carries its size, so its place is kept while it loads; like the
 * site's own pictures, it is fetched as it nears the screen.
 */
export function ArtPicture({ art, sizes }: { art: NotionArtPicture; sizes: string }) {
  return (
    <picture>
      {art.mobile ? (
        <source media={PHONE_SCREENS} srcSet={pictureProps(art.mobile.src, sizes).srcSet} sizes={sizes} width={art.mobile.width} height={art.mobile.height} />
      ) : null}
      <img {...pictureProps(art.desktop.src, sizes)} alt={art.alt} width={art.desktop.width} height={art.desktop.height} loading="lazy" decoding="async" />
    </picture>
  );
}
