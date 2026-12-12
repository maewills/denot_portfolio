import type { Metadata } from "next";
import "./globals.css";
import "./site-pages.css";
import "./season-tokens.css";
import "./seasons.css";
import "./season-lights.css";
import { fontVariables } from "./fonts";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CookieConsent } from "@/components/consent/CookieConsent";
import { OrnamentDefs } from "@/components/ornaments/Ornaments";
import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider";
import { HeadKeeper } from "@/components/providers/HeadKeeper";
import { ErrorWords } from "@/components/providers/ErrorWords";
import { getSiteContent } from "@/lib/content/store";
import { siteMetadata } from "@/lib/seo/metadata";
import { structuredData } from "@/lib/seo/jsonld";
import { resolveCopy, wordsFor } from "@/lib/copy/slots";
import { COOKIE_SLOTS, ERROR_SLOTS, SKIP_SLOTS } from "@/lib/copy/surfaces";
import { portraitOf, portraitUrl } from "@/lib/site/author";
import { PROFILES } from "@/lib/site/person";
import { SEASON_BOOT_SCRIPT } from "@/lib/season/boot";
import { CONSENT_BOOT_SCRIPT } from "@/lib/analytics/boot";
import { NO_SCRIPT_CSS } from "@/lib/motion/entrance";
import { SeasonNight } from "@/components/season/SeasonNight";
import { SeasonKeeper } from "@/components/season/SeasonKeeper";
import { JsonLd } from "@/components/JsonLd";
import { Markup } from "@/components/Markup";
import { SkipLink } from "@/components/chrome/SkipLink";

/** Every page starts from the site's metadata, its words from Site Copy slots
 *  (src/lib/seo/metadata.ts). */
export async function generateMetadata(): Promise<Metadata> {
  return siteMetadata(await getSiteContent());
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  colorScheme: "light",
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
    // The season attributes, and data-consent for a visitor who has not chosen,
    // are written before first paint by the boot scripts (src/lib/season/boot.ts,
    // src/lib/analytics/boot.ts), so <html> differs from the server's on purpose.
    // The font classes define the three typefaces' variables (src/app/fonts.ts):
    // served from the site itself, so no page asks Google for anything.
    <html lang="en" className={fontVariables} data-season="autumn" data-deco="off" suppressHydrationWarning>
      <head>
        {/* The first script in <head> (React puts the <link>s above it): a returning visitor's season, before anything paints.
            It also owns the theme-color meta (autumn's is today's #ECDBA9). */}
        <Markup as="script" html={SEASON_BOOT_SCRIPT} />
        {/* An undecided visitor, marked before anything paints, so the cookie
            banner already in the page shows from the first paint (src/lib/analytics/boot.ts) */}
        <Markup as="script" html={CONSENT_BOOT_SCRIPT} />
        {/* What script brings in is drawn unseen until it does (globals.css,
            "Entrances"); with scripting off it is simply there. */}
        <noscript>
          <Markup as="style" html={NO_SCRIPT_CSS} />
        </noscript>
        {/* Her profiles, declared as hers (src/lib/site/person.ts) */}
        {PROFILES.map((profile) => (
          <link key={profile.id} rel="me" href={profile.href} />
        ))}
      </head>
      <body>
        {/* First for the keyboard: past the nav to the page (globals.css, .skip-link) */}
        <SkipLink label={wordsFor(copy, SKIP_SLOTS)("nav.skip")} />
        <JsonLd data={structuredData(copy, portraitUrl(portraitOf(people)))} />
        {/* First, so the visitor's season is back before anything else draws */}
        <SeasonKeeper />
        <OrnamentDefs />
        <SmoothScroll>
          {/* A page that fails draws src/app/error.tsx, in these words */}
          <ErrorWords words={resolveCopy(copy, ERROR_SLOTS)}>
            {children}
            {modal}
          </ErrorWords>
        </SmoothScroll>
        <SeasonNight />
        {/* One of each head tag after a link pressed as the page woke (src/lib/seo/head-orphans.ts) */}
        <HeadKeeper />
        <AnalyticsProvider />
        <CookieConsent words={resolveCopy(copy, COOKIE_SLOTS)} />
      </body>
    </html>
  );
}
