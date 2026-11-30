import Image from "next/image";

import type { Project } from "@/types";
import styles from "./Folio.module.css";

interface ProductShotProps {
  project: Project;
  device: "desktop" | "phone";
  /** What the frame says while the project has no screenshot ("Coming soon"). */
  soon: string;
  /** Load at once (used for the copies on a turning page, which must not pop in). */
  eager?: boolean;
  sizes?: string;
}

/**
 * A product screenshot in a browser or phone frame. A project without one
 * (Project.shots) keeps the frame, which says the screenshot is coming.
 */
export function ProductShot({ project, device, soon, eager = false, sizes }: ProductShotProps) {
  const shot = project.shots?.[device];
  const phone = device === "phone";
  return (
    <div className={`${styles.shot} ${phone ? styles.phoneShot : ""}`} data-device={device} data-soon={shot ? undefined : ""}>
      <div className={styles.bar} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      {shot ? (
        <div className={styles.screen}>
          <Image
            src={shot.src}
            alt={shot.alt}
            fill
            sizes={sizes ?? (phone ? "(min-width: 900px) 12vw, 30vw" : "(min-width: 900px) 40vw, 80vw")}
            loading={eager ? "eager" : "lazy"}
            draggable={false}
          />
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
