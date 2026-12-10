/**
 * The frame every Field Notes page sits in (src/components/field-notes/FieldNotesFrame.tsx):
 * the site's own PageFrame, named for analytics, its postmark carrying the
 * section's name and, on a note, its day.
 */
import type React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// the site's frame reads Notion: stood in for by one that shows what it was given
vi.mock("@/components/chrome/PageFrame", () => ({
  PageFrame: ({ location, postmark, children }: { location: string; postmark?: { top: string; date?: string }; children: React.ReactNode }) => (
    <main data-location={location} data-top={postmark?.top} data-date={postmark?.date}>
      {children}
    </main>
  ),
}));

import { FieldNotesFrame } from "./FieldNotesFrame";

describe("FieldNotesFrame", () => {
  it("sits its page in the site's frame, named field_notes, the section's name round the postmark", () => {
    const html = renderToStaticMarkup(
      <FieldNotesFrame name="Field Notes">
        <p>a note</p>
      </FieldNotesFrame>,
    );
    expect(html).toBe('<main data-location="field_notes" data-top="Field Notes"><p>a note</p></main>');
  });

  it("puts a note's day across the postmark", () => {
    const html = renderToStaticMarkup(
      <FieldNotesFrame name="Field Notes" date="04.11.26">
        x
      </FieldNotesFrame>,
    );
    expect(html).toContain('data-date="04.11.26"');
  });
});
