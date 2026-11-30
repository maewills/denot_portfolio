import type { Metadata } from "next";
import Link from "next/link";
import { getSiteContent } from "@/lib/content/store";
import { pageMetadata } from "@/lib/copy/metadata";
import { makeT, resolveCopy } from "@/lib/copy/slots";

/** The words come from Notion, read at most once a minute (src/lib/content/store.ts). */
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await getSiteContent(), "terms", "/terms");
}

export default async function TermsOfService() {
  const { copy } = await getSiteContent();
  const t = makeT(resolveCopy(copy, ["legal.", "terms."]));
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
          {t("terms.title")}
        </h1>

        <div style={{
          fontSize: '1.1rem',
          lineHeight: 1.7,
          color: 'var(--color-charcoal)',
          fontFamily: 'var(--font-sans)',
        }}>
          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("legal.updated.label")}</strong> {t("terms.updated")}
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.welcome")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.services.title")}
          </h2>
          
          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.services.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.responsibilities.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.responsibilities.intro")}
          </p>

          <ul style={{ marginBottom: '1.5rem', paddingLeft: '1.5rem' }}>
            {t("terms.responsibilities.1") ? <li style={{ marginBottom: '0.5rem' }}>{t("terms.responsibilities.1")}</li> : null}
            {t("terms.responsibilities.2") ? <li style={{ marginBottom: '0.5rem' }}>{t("terms.responsibilities.2")}</li> : null}
            {t("terms.responsibilities.3") ? <li style={{ marginBottom: '0.5rem' }}>{t("terms.responsibilities.3")}</li> : null}
            {t("terms.responsibilities.4") ? <li style={{ marginBottom: '0.5rem' }}>{t("terms.responsibilities.4")}</li> : null}
            {t("terms.responsibilities.5") ? <li style={{ marginBottom: '0.5rem' }}>{t("terms.responsibilities.5")}</li> : null}
          </ul>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.ip.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.ip.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.clientWork.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.clientWork.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.liability.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.liability.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.privacy.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.privacy.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.termination.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.termination.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.changes.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.changes.body")}
          </p>

          <h2 style={{
            fontSize: '1.8rem',
            fontFamily: 'var(--font-display)',
            color: 'var(--color-ink)',
            marginTop: '2.5rem',
            marginBottom: '1rem',
          }}>
            {t("terms.contact.title")}
          </h2>

          <p style={{ marginBottom: '1.5rem' }}>
            {t("terms.contact.intro")}
          </p>

          <p style={{ marginBottom: '1.5rem' }}>
            <strong>{t("legal.email.label")}</strong>{` ${t("terms.contact.email")}`}<br />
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
              {t("terms.footnote")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
