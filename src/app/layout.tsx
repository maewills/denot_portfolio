import type { Metadata } from "next";
import "./globals.css";
import "./site-pages.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CookieConsent } from "@/components/CookieConsent";
import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider";
import { ABOUT_PATH, ORGANIZATION, PERSON, PROFILES, SITE_URL, siteJsonLd } from "@/lib/site/person";

const TITLE = `Denot — AppCraft for the Strange, by ${PERSON.name}`;
const DESCRIPTION = `Denot is the London studio of ${PERSON.name}, product, UX and web designer: carefully considered apps, websites and digital worlds.`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: ORGANIZATION.name,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
  keywords: [
    PERSON.name,
    ...PERSON.alternateNames,
    "product designer London",
    "UX designer",
    "web designer",
    "founder",
    "Denot",
    "Starboard Daily Vision Board",
    "The Dead Good Club",
    "digital experience design",
    "learning experience design",
  ],
  authors: [{ name: PERSON.name, url: `${SITE_URL}${ABOUT_PATH}` }],
  creator: PERSON.name,
  publisher: ORGANIZATION.name,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  // Set these on Vercel to prove the site is yours to Google Search Console
  // and Bing Webmaster Tools (docs/seo.md). Unset, no tag is written.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "/",
    siteName: ORGANIZATION.name,
    locale: "en_GB",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

// Structured data: who made the site, her studio and her app, the same on
// every page (src/lib/site/person.ts).
const structuredData = siteJsonLd();

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: '#ECDBA9',
  colorScheme: 'light',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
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
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;0,700;1,300;1,400;1,500;1,600&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        <SmoothScroll>{children}</SmoothScroll>
        <AnalyticsProvider />
        <CookieConsent />
      </body>
    </html>
  );
}
