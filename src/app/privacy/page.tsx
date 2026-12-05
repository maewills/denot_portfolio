import type { Metadata } from "next";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { Labelled, LegalContact, LegalHeading, LegalItem, LegalList, LegalPage, LegalText } from "@/components/LegalPage";
import { getSiteContent } from "@/lib/content/store";
import { pageMetadata } from "@/lib/seo/metadata";
import { fillNodes } from "@/lib/copy/nodes";
import { resolveCopy } from "@/lib/copy/slots";
import { listOf } from "@/lib/copy/reader";
import { makeT } from "@/lib/copy/words";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getSiteContent(), "privacy", "/privacy");
}

export default async function PrivacyPolicy() {
  const { copy } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["legal.", "privacy.", "cookie.settings"]));
  return (
    <LegalPage back={t("legal.back")} title={t("privacy.title")} footnote={t("privacy.footnote")}>
      <LegalText>
        <Labelled label={t("legal.updated.label")}>{t("privacy.updated")}</Labelled>
      </LegalText>

      <LegalHeading>{t("privacy.collect.title")}</LegalHeading>

      <LegalText>
        {t("privacy.collect.intro")}
      </LegalText>

      <LegalList>
        <LegalItem>
          <Labelled label={t("privacy.collect.logData.label")}>{t("privacy.collect.logData")}</Labelled>
        </LegalItem>
        <LegalItem>
          <Labelled label={t("privacy.collect.cookies.label")}>{t("privacy.collect.cookies")}</Labelled>
        </LegalItem>
        <LegalItem>
          <Labelled label={t("privacy.collect.analytics.label")}>{t("privacy.collect.analytics")}</Labelled>
        </LegalItem>
      </LegalList>

      <LegalHeading>{t("privacy.use.title")}</LegalHeading>

      <LegalText>
        {t("privacy.use.intro")}
      </LegalText>

      <LegalList>
        {listOf(t, (n) => `privacy.use.${n}`).map((item, i) => <LegalItem key={i}>{item}</LegalItem>)}
      </LegalList>

      <LegalHeading>{t("privacy.cookies.title")}</LegalHeading>

      <LegalText>
        {t("privacy.cookies.intro")}
      </LegalText>

      <LegalText>
        <Labelled label={t("privacy.cookies.essential.label")}>{t("privacy.cookies.essential")}</Labelled>
      </LegalText>

      <LegalText>
        <Labelled label={t("privacy.cookies.season.label")}>{t("privacy.cookies.season")}</Labelled>
      </LegalText>

      <LegalText>
        <Labelled label={t("privacy.cookies.analytics.label")}>{t("privacy.cookies.analytics")}</Labelled>
      </LegalText>

      <LegalList>
        <LegalItem>
          <strong>{t("privacy.cookies.posthog.label")}</strong>
          {fillNodes(` ${t("privacy.cookies.posthog")}`, { cookie: <code>ph_&lt;id&gt;_posthog</code> })}
        </LegalItem>
        <LegalItem>
          <strong>{t("privacy.cookies.ga.label")}</strong>
          {fillNodes(` ${t("privacy.cookies.ga")}`, { cookie: <code>_ga</code>, cookie2: <code>_ga_&lt;id&gt;</code> })}
        </LegalItem>
      </LegalList>

      <LegalText>
        {fillNodes(
          t("privacy.cookies.choice"),
          { button: <CookieSettingsButton style={{ color: 'var(--color-ink)', fontWeight: 500 }}>{t("cookie.settings")}</CookieSettingsButton> },
          { spaceApart: ["button"] },
        )}
      </LegalText>

      <LegalHeading>{t("privacy.security.title")}</LegalHeading>

      <LegalText>
        {t("privacy.security.body")}
      </LegalText>

      <LegalHeading>{t("privacy.thirdParty.title")}</LegalHeading>

      <LegalText>
        {t("privacy.thirdParty.body")}
      </LegalText>

      <LegalHeading>{t("privacy.rights.title")}</LegalHeading>

      <LegalText>
        {t("privacy.rights.intro")}
      </LegalText>

      <LegalList>
        {listOf(t, (n) => `privacy.rights.${n}`).map((item, i) => <LegalItem key={i}>{item}</LegalItem>)}
      </LegalList>

      <LegalHeading>{t("privacy.contact.title")}</LegalHeading>

      <LegalText>
        {t("privacy.contact.intro")}
      </LegalText>

      <LegalContact emailLabel={t("legal.email.label")} email={t("privacy.contact.email")} websiteLabel={t("legal.website.label")} website={t("legal.website")} />
    </LegalPage>
  );
}
