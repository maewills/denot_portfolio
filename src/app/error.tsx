"use client";

import { useEffect } from "react";

import { LegalPage, LegalText } from "@/components/LegalPage";
import { useErrorWords } from "@/components/providers/ErrorWords";
import { makeT } from "@/lib/copy/words";
import { logFor } from "@/lib/log/log";

/**
 * Where a page that fails on purpose lands: a note whose body Notion would
 * not give, or a note asked for while Notion could not be read at all
 * (src/lib/content/missing.ts). The site's own words, and a way to try again.
 */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = makeT(useErrorWords());
  useEffect(() => {
    logFor("page").error("could not be drawn:", error.digest ?? error.message);
  }, [error]);
  return (
    <LegalPage back={t("legal.back")} title={t("error.title")} footnote={t("error.footnote")}>
      <LegalText>{t("error.body")}</LegalText>
      <LegalText>
        <button type="button" className="btn btn-primary" onClick={reset}>
          {t("error.retry")}
        </button>
      </LegalText>
    </LegalPage>
  );
}
