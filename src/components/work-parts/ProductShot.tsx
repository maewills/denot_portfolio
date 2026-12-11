import Image from "next/image";

import { pictureProps } from "@/lib/media/display-widths";
import type { ProjectShot } from "@/lib/site/project-types";
import styles from "./ProductShot.module.css";

type ProductShotProps = {
  /** The work's screenshots, by screen (Project.shots, WorkEntry.shots). */
  shots: Partial<Record<"desktop" | "phone", ProjectShot>> | undefined;
  device: "desktop" | "phone";
  /** What the frame says while the project has no screenshot ("Coming soon"). */
  soon: string;
  /** Load at once (used for the copies on a turning page, which must not pop in). */
  eager?: boolean;
  /**
   * The first picture its page shows (a case study's, at its own address):
   * loaded at once and before the others (fetchpriority high), as the
   * largest thing on the first screen is.
   */
  lead?: boolean;
  sizes?: string;
};

/**
 * A product screenshot in a browser or phone frame. Work without one keeps the
 * frame, which says the screenshot is coming. A picture uploaded in Notion
 * (`remote`) comes through the site's media route, which sends it at the width
 * the frame is shown (src/lib/media/display-widths.ts), so a screenshot
 * uploaded at full size is not downloaded at full size into a phone's frame.
 */
export function ProductShot({ shots, device, soon, eager = false, lead = false, sizes: shown }: ProductShotProps) {
  const shot = shots?.[device];
  const phone = device === "phone";
  const sizes = shown ?? (phone ? "(min-width: 900px) 12vw, 30vw" : "(min-width: 900px) 40vw, 80vw");
  return (
    <div className={`${styles.shot} ${phone ? styles.phoneShot : ""}`} data-device={device} data-soon={shot ? undefined : ""}>
      <div className={styles.bar} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      {shot?.remote ? (
        <div className={styles.screen}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the media route sizes it, not next/image */}
          <img {...pictureProps(shot.src, sizes, { eager: lead })} {...(lead ? {} : { loading: eager ? "eager" : "lazy" })} alt={shot.alt} className={styles.fill} draggable={false} />
        </div>
      ) : shot ? (
        <div className={styles.screen}>
          <Image src={shot.src} alt={shot.alt} fill sizes={sizes} loading={eager || lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : undefined} draggable={false} />
        </div>
      ) : (
        // Said once per pair of frames: the phone's copy is for the eye only.
        <p className={styles.soon} aria-hidden={phone ? "true" : undefined}>
          {soon}
        </p>
      )}
    </div>
  );
}
