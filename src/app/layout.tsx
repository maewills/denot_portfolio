import type { Metadata } from "next";
import "./globals.css";
import "./site-pages.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CookieConsent } from "@/components/CookieConsent";
import { OrnamentDefs } from "@/components/ornaments/Ornaments";
import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider";
import { getSiteContent } from "@/lib/content/store";
import { siteMetadata, structuredData } from "@/lib/copy/metadata";
import { resolveCopy } from "@/lib/copy/slots";
import { COOKIE_SLOTS } from "@/lib/copy/surfaces";
import { portraitOf, portraitUrl } from "@/lib/site/author";
import { PROFILES } from "@/lib/site/person";

/** Every page starts from the site's metadata, its words from Site Copy slots
 *  (src/lib/copy/metadata.ts). */
export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata(await getSiteContent());
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#ECDBA9',
  colorScheme: 'light',
};

export default async function RootLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  /** A case study opened over the current page (src/app/@modal). */
  modal: React.ReactNode;
}) {
  // Structured data ties denot.app to Megan Williams and Starboard Manifest
  // for search engines; its words are Site Copy slots like any other.
  const { copy, people } = await getSiteContent();
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        {/* Her profiles, declared as hers (src/lib/site/person.ts) */}
        {PROFILES.map((profile) => (
          <link key={profile.id} rel="me" href={profile.href} />
        ))}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..900,0..100;1,9..144,300..900,0..100&family=Ysabeau+Office:ital,wght@0,300..700;1,300..700&family=Reenie+Beanie&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(copy, portraitUrl(portraitOf(people)))).replace(/</g, "\\u003c") }}
        />
        <OrnamentDefs />
        <SmoothScroll>
          {children}
          {modal}
        </SmoothScroll>
        <AnalyticsProvider />
        <CookieConsent words={resolveCopy(copy, COOKIE_SLOTS)} />
      </body>
    </html>
  );
}
