import { mediaUrl } from "@/lib/media/media";
import { pictureProps } from "@/lib/media/display-widths";
import type { Icon } from "@/lib/notion/types";

/** A page's or a callout's icon: an emoji as text, a picture through /media/. */
export function NotionIcon({ icon, size = 22, className = "" }: { icon: Icon; size?: number; className?: string }) {
  if (icon.type === "emoji") {
    return (
      <span className={`n-icon ${className}`.trim()} aria-hidden="true">
        {icon.emoji}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...pictureProps(mediaUrl(icon.media, "icon"), size)}
      alt=""
      width={size}
      height={size}
      className={`n-icon n-icon-image ${className}`.trim()}
    />
  );
}
