import type React from "react";

import { PageFrame } from "@/components/chrome/PageFrame";

/**
 * The frame every Field Notes page sits in: the site's own (PageFrame), so a
 * note reads as a page of denot.app rather than a blog bolted on. Its
 * postmark carries the section's name round the ring (`name`), and on a note
 * the day it was published (`date`, in numbers).
 */
export function FieldNotesFrame({ name, date, children }: { name: string; date?: string; children: React.ReactNode }) {
  return (
    <PageFrame location="field_notes" postmark={{ top: name, date }}>
      {children}
    </PageFrame>
  );
}
