import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import { getSiteContent } from "@/lib/content/store";
import { pageMetadata } from "@/lib/copy/metadata";
import { fillNodes } from "@/lib/copy/nodes";
import { makeT, resolveCopy } from "@/lib/copy/slots";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getSiteContent(), "privacy", "/privacy");
}

export default async function PrivacyPolicy() {
  const { copy } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["legal.", "privacy.", "cookie.settings"]));
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--color-paper)',
      padding: 'clamp(40px, 8vw, 80px)',
      fontFamily: 'var(--font-serif)',
    }}>
      <div style={{
        maxWidth: '800px',
        margin: '0 auto',
      }}>
        {/* Header */}
        <Link 
          href="/"
          style={{
            color: 'var(--color-ink)',
            textDecoration: 'none',
            fontSize: '1rem',
            marginBottom: '2rem',
            display: 'inline-block',
            fontFamily: 'var(--font-sans)',
          }}
        >
          {`← ${t("legal.back")}`}
        </Link>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          color: 'var(--color-ink)',
          fontFamily: 'var(--font-display)',
          letterSpacing: '-0.03em',
          marginBottom: '2rem',
          lineHeight: 1,
        }}>
          {t("privacy.title")}
        </h1>

        <div style={{
          fontSize: '1.1rem',
          lineHeight: 1.7,
          color: 'var(--color-charcoal)',
          fontFamily: 'var(--font-sans)',
        }}>
          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("legal.updated.label")}</strong>{` ${t("privacy.updated")}`}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.collect.title")}
          </h2>
          
          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.collect.intro")}
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>{t("privacy.collect.logData.label")}</strong>{` ${t("privacy.collect.logData")}`}
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>{t("privacy.collect.cookies.label")}</strong>{` ${t("privacy.collect.cookies")}`}
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>{t("privacy.collect.analytics.label")}</strong>{` ${t("privacy.collect.analytics")}`}
            </li>
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.use.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.use.intro")}
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            {t("privacy.use.1") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.use.1")}</li> : null}
            {t("privacy.use.2") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.use.2")}</li> : null}
            {t("privacy.use.3") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.use.3")}</li> : null}
            {t("privacy.use.4") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.use.4")}</li> : null}
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.cookies.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.cookies.intro")}
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("privacy.cookies.essential.label")}</strong>{` ${t("privacy.cookies.essential")}`}
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("privacy.cookies.season.label")}</strong>{` ${t("privacy.cookies.season")}`}
          </p>
          
          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("privacy.cookies.analytics.label")}</strong>{` ${t("privacy.cookies.analytics")}`}
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>{t("privacy.cookies.posthog.label")}</strong>
              {fillNodes(` ${t("privacy.cookies.posthog")}`, { cookie: <code>ph_&lt;id&gt;_posthog</code> })}
            </li>
            <li style={{ marginBottom: '0.5rem' }}>
              <strong>{t("privacy.cookies.ga.label")}</strong>
              {fillNodes(` ${t("privacy.cookies.ga")}`, { cookie: <code>_ga</code>, cookie2: <code>_ga_&lt;id&gt;</code> })}
            </li>
          </ul>

          <p style={{ marginBottom: '1.5rem' }}>
            {fillNodes(
              t("privacy.cookies.choice"),
              { button: <CookieSettingsButton style={{ color: 'var(--color-ink)', fontWeight: 500 }}>{t("cookie.settings")}</CookieSettingsButton> },
              { spaceApart: ["button"] },
            )}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.security.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.security.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.thirdParty.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.thirdParty.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.rights.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.rights.intro")}
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            {t("privacy.rights.1") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.rights.1")}</li> : null}
            {t("privacy.rights.2") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.rights.2")}</li> : null}
            {t("privacy.rights.3") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.rights.3")}</li> : null}
            {t("privacy.rights.4") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.rights.4")}</li> : null}
            {t("privacy.rights.5") ? <li style={{ marginBottom: '0.5rem' }}>{t("privacy.rights.5")}</li> : null}
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("privacy.contact.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("privacy.contact.intro")}
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("legal.email.label")}</strong>{` ${t("privacy.contact.email")}`}<br />
            <strong>{t("legal.website.label")}</strong> <a href="https://denot.app" style={{ color: 'var(--color-ink)' }}>{t("legal.website")}</a>
          </p>

          <span className="orn-flourish" aria-hidden="true" style={{ marginTop: '3rem', marginInline: 0 }} />
          <div style={{
            marginTop: '1.5rem',
            fontSize: '0.9rem',
            color: 'var(--color-ash)',
            fontFamily: 'var(--font-sans)',
          }}>
            <p>
              {t("privacy.footnote")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
