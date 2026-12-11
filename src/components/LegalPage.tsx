import Link from "next/link";
import type { ReactNode } from "react";

import { MAIN_ID } from "@/components/chrome/SkipLink";

/**
 * The frame of a legal page (Privacy, Terms, and the page for an address
 * the site has none for): the page's main landmark, with the way back home,
 * the title, the sections handed in, then the flourish and the footnote. The pieces
 * below are what its sections are made of.
 */
export function LegalPage({ back, title, footnote, children }: { back: string; title: string; footnote: string; children: ReactNode }) {
  return (
    <main id={MAIN_ID} style={{
      minHeight: "100vh",
      backgroundColor: "var(--color-paper)",
      padding: "clamp(40px, 8vw, 80px)",
      fontFamily: "var(--font-serif)",
    }}>
      <div style={{
        maxWidth: "800px",
        margin: "0 auto",
      }}>
        <Link
          href="/"
          style={{
            color: "var(--color-ink)",
            textDecoration: "none",
            fontSize: "1rem",
            marginBottom: "2rem",
            display: "inline-block",
            fontFamily: "var(--font-sans)",
          }}
        >
          {`← ${back}`}
        </Link>

        <h1 style={{
          fontSize: "clamp(2.5rem, 6vw, 4rem)",
          color: "var(--color-ink)",
          fontFamily: "var(--font-display)",
          letterSpacing: "-0.03em",
          marginBottom: "2rem",
          lineHeight: 1,
        }}>
          {title}
        </h1>

        <div style={{
          fontSize: "1.1rem",
          lineHeight: 1.7,
          color: "var(--color-charcoal)",
          fontFamily: "var(--font-sans)",
        }}>
          {children}

          <span className="orn-flourish" aria-hidden="true" style={{ marginTop: "3rem", marginInline: 0 }} />
          <div style={{
            marginTop: "1.5rem",
            fontSize: "0.9rem",
            color: "var(--color-ash)",
            fontFamily: "var(--font-sans)",
          }}>
            <p>
              {footnote}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

/** A section's heading. */
export function LegalHeading({ children }: { children: ReactNode }) {
  return (
    <h2 style={{
      fontSize: "1.8rem",
      fontFamily: "var(--font-display)",
      color: "var(--color-ink)",
      marginTop: "2.5rem",
      marginBottom: "1rem",
    }}>
      {children}
    </h2>
  );
}

/** A paragraph. */
export function LegalText({ children }: { children: ReactNode }) {
  return <p style={{ marginBottom: "1.5rem" }}>{children}</p>;
}

/** A bulleted list, of LegalItems. */
export function LegalList({ children }: { children: ReactNode }) {
  return <ul style={{ marginBottom: "1.5rem", paddingLeft: "1.5rem" }}>{children}</ul>;
}

export function LegalItem({ children }: { children: ReactNode }) {
  return <li style={{ marginBottom: "0.5rem" }}>{children}</li>;
}

/** Words after their label in bold: "Email: someone@…". */
export function Labelled({ label, children }: { label: string; children: string }) {
  return (
    <>
      <strong>{label}</strong>{` ${children}`}
    </>
  );
}

/** Where to write, and the site's own address: the end of the Contact section. */
export function LegalContact({ emailLabel, email, websiteLabel, website }: { emailLabel: string; email: string; websiteLabel: string; website: string }) {
  return (
    <LegalText>
      <Labelled label={emailLabel}>{email}</Labelled><br />
      <strong>{websiteLabel}</strong> <a href="https://denot.app" style={{ color: "var(--color-ink)" }}>{website}</a>
    </LegalText>
  );
}
