import Image from "next/image";

import type { Project } from "@/types";
import styles from "./Folio.module.css";

/** How many blocks each drawn stand-in is made of. */
const BLOCKS: Record<Project["shotStyle"], number> = { board: 10, badges: 10, reader: 8, shop: 6 };

interface ProductShotProps {
  project: Project;
  device: "desktop" | "phone";
  /** Load at once (used for the copies on a turning page, which must not pop in). */
  eager?: boolean;
  sizes?: string;
}

/**
 * A product screenshot in a browser or phone frame. Until the project has a
 * real one (Project.shots), a drawn stand-in fills the same frame.
 */
export function ProductShot({ project, device, eager = false, sizes }: ProductShotProps) {
  const shot = project.shots?.[device];
  const phone = device === "phone";
  return (
    <div
      className={`${styles.shot} ${phone ? styles.phoneShot : ""}`}
      data-device={device}
      data-placeholder={shot ? undefined : ""}
    >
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
        <div className={`${styles.ui} ${styles[project.shotStyle]}`} aria-hidden="true">
          {Array.from({ length: phone ? 6 : BLOCKS[project.shotStyle] }, (_, k) => (
            <b key={k} />
          ))}
        </div>
      )}
    </div>
  );
}
