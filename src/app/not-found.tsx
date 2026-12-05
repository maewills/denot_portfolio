import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage, LegalText } from "@/components/LegalPage";
import { getSiteContent } from "@/lib/content/store";
import { resolveCopy } from "@/lib/copy/slots";
import { NOT_FOUND_SLOTS } from "@/lib/copy/surfaces";
import { makeT } from "@/lib/copy/words";

async function words() {
  return makeT(resolveCopy((await getSiteContent()).copy, NOT_FOUND_SLOTS));
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await words())("meta.notfound.title"), robots: { index: false } };
}

/** Any address the site has no page for, and a note, tag or case study that
 *  is not there: the site's own words and frame, with a way on. */
export default async function NotFound() {
  const t = await words();
  return (
    <LegalPage back={t("legal.back")} title={t("notfound.title")} footnote={t("notfound.footnote")}>
      <LegalText>{t("notfound.body")}</LegalText>
      <LegalText>
        <Link href="/field-notes" className="btn btn-secondary btn-arrow" data-track-location="not_found">
          {t("notfound.notes")}
        </Link>
      </LegalText>
    </LegalPage>
  );
}
