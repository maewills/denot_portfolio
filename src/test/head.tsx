/**
 * What React puts in a page's head for a part of the page. Rendered on the
 * server as a whole document, React hoists every picture that is neither lazy
 * nor `fetchPriority="low"` into a `<link rel="preload" as="image">` there,
 * ahead of the stylesheets and scripts (docs/performance.md, "Which pictures
 * load first"). A part rendered alone has no head to hoist into.
 */
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";

/** The head of a document holding `ui`, as the server sends it. */
export function headOf(ui: ReactNode): string {
  const html = renderToString(
    <html lang="en">
      {/* eslint-disable-next-line @next/next/no-head-element -- a bare document, as the server writes one, to see what React hoists into it */}
      <head />
      <body>{ui}</body>
    </html>
  );
  return html.slice(0, html.indexOf("</head>"));
}

/** The images preloaded in a head: each one's address, or the first of its set. */
export function preloadedImages(head: string): string[] {
  return [...head.matchAll(/<link rel="preload" as="image"[^>]*>/g)].map((m) => {
    const link = m[0];
    return (link.match(/href="([^"]*)"/) ?? link.match(/imageSrcSet="([^ ,"]*)/))![1];
  });
}
