"use client";

import { useEffect, useState, type RefObject } from "react";

/** How a piece of the opening leaves. Define one outside the component, so
 *  it is the same object on every render. */
export type FadeAway = {
  /** How long it shows before it starts to go (ms). */
  after: number;
  /** The CSS transition it goes by. */
  transition: string;
  /** How long after it starts to go it is taken out of the page (ms): the
   *  transition's length, and a little over. */
  goneAfter: number;
  /** Hidden from the moment it starts to go, so nothing under it is covered. */
  hideAtOnce?: boolean;
};

/**
 * Fades the element out a while after it is first drawn, then stops drawing
 * it: false once it is gone, when the component should return null.
 */
export function useFadeAway(ref: RefObject<HTMLElement | null>, fade: FadeAway): boolean {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    let gone: ReturnType<typeof setTimeout> | undefined;
    const going = setTimeout(() => {
      const element = ref.current;
      if (!element) return;
      element.style.transition = fade.transition;
      element.style.opacity = "0";
      if (fade.hideAtOnce) element.style.visibility = "hidden";
      gone = setTimeout(() => setIsVisible(false), fade.goneAfter);
    }, fade.after);

    return () => {
      clearTimeout(going);
      clearTimeout(gone);
    };
  }, [ref, fade]);

  return isVisible;
}
