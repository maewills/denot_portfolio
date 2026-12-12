"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { servedHead, sweepHead } from "@/lib/seo/head-orphans";

/** The head tags the server sent, read as this module loads: before React
 *  hydrates, while each one is still the server's. */
const SERVED = typeof document === "undefined" ? null : servedHead(document);

/**
 * Keeps one of each head tag across navigations. Mounted once, in the root
 * layout: after each navigation it takes out the first page's head tags that
 * React left behind when a link was pressed before they had hydrated
 * (src/lib/seo/head-orphans.ts). The new page's tags can stream in after the
 * page itself, so it goes on watching the head until the next navigation.
 */
export function HeadKeeper() {
  const pathname = usePathname();
  const shown = useRef(pathname);

  useEffect(() => {
    if (!SERVED || shown.current === pathname) return;
    shown.current = pathname;
    const served = SERVED;
    const sweep = () => void sweepHead(document.head, served);
    const watch = new MutationObserver(sweep);
    watch.observe(document.head, { childList: true });
    sweep();
    return () => watch.disconnect();
  }, [pathname]);

  return null;
}
