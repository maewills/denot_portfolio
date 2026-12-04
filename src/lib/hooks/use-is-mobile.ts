"use client";

import { useEffect, useState } from "react";

/** The width (px) below which the site lays itself out for a phone. */
export const MOBILE_BELOW = 768;

/** Whether the window is as narrow as a phone's, read now. */
export const isMobileWidth = (): boolean => window.innerWidth < MOBILE_BELOW;

/**
 * Whether the window is as narrow as a phone's, kept up through resizes.
 * False on the server and on the first paint, so both draw the desktop.
 */
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(isMobileWidth());
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  return isMobile;
}
