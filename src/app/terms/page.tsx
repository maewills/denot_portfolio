import type { Metadata } from "next";
import { Labelled, LegalContact, LegalHeading, LegalItem, LegalList, LegalPage, LegalText } from "@/components/LegalPage";
import { getSiteContent } from "@/lib/content/store";
import { pageMetadata } from "@/lib/seo/metadata";
import { resolveCopy } from "@/lib/copy/slots";
import { listOf } from "@/lib/copy/reader";
import { makeT } from "@/lib/copy/words";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getSiteContent(), "terms", "/terms");
}

export default async function TermsOfService() {
  const { copy } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["legal.", "terms."]));
  return (
    <LegalPage back={t("legal.back")} title={t("terms.title")} footnote={t("terms.footnote")}>
      <LegalText>
        <Labelled label={t("legal.updated.label")}>{t("terms.updated")}</Labelled>
      </LegalText>

      <LegalText>
        {t("terms.welcome")}
      </LegalText>

      <LegalHeading>{t("terms.services.title")}</LegalHeading>

      <LegalText>
        {t("terms.services.body")}
      </LegalText>

      <LegalHeading>{t("terms.responsibilities.title")}</LegalHeading>

      <LegalText>
        {t("terms.responsibilities.intro")}
      </LegalText>

      <LegalList>
        {listOf(t, (n) => `terms.responsibilities.${n}`).map((item, i) => <LegalItem key={i}>{item}</LegalItem>)}
      </LegalList>

      <LegalHeading>{t("terms.ip.title")}</LegalHeading>

      <LegalText>
        {t("terms.ip.body")}
      </LegalText>

      <LegalHeading>{t("terms.clientWork.title")}</LegalHeading>

      <LegalText>
        {t("terms.clientWork.body")}
      </LegalText>

      <LegalHeading>{t("terms.liability.title")}</LegalHeading>

      <LegalText>
        {t("terms.liability.body")}
      </LegalText>

      <LegalHeading>{t("terms.privacy.title")}</LegalHeading>

      <LegalText>
        {t("terms.privacy.body")}
      </LegalText>

      <LegalHeading>{t("terms.termination.title")}</LegalHeading>

      <LegalText>
        {t("terms.termination.body")}
      </LegalText>

      <LegalHeading>{t("terms.changes.title")}</LegalHeading>

      <LegalText>
        {t("terms.changes.body")}
      </LegalText>

      <LegalHeading>{t("terms.contact.title")}</LegalHeading>

      <LegalText>
        {t("terms.contact.intro")}
      </LegalText>

      <LegalContact emailLabel={t("legal.email.label")} email={t("terms.contact.email")} websiteLabel={t("legal.website.label")} website={t("legal.website")} />
    </LegalPage>
  );
}
