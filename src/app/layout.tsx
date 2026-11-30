import type { Metadata } from "next";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CookieConsent } from "@/components/CookieConsent";
import { AnalyticsProvider } from "@/components/providers/AnalyticsProvider";

export const metadata: Metadata = {
  metadataBase: new URL("https://denot.app"),
  title: "Denot; AppCraft for the Strange",
  description:
    "Designing and building carefully considered apps, websites, and digital worlds. Where craft, atmosphere, and engineering meet.",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
  keywords: [
    "digital design",
    "app development",
    "web development",
    "product design",
    "brand creation",
    "digital experiences",
    "craft",
    "atmosphere",
    "engineering",
    "Megan Williams",
    "Mae Wills",
    "Megan Williams designer London",
    "Starboard Manifest",
    "Denot",
  ],
  authors: [
    { name: "Megan Williams", url: "https://www.linkedin.com/in/maewills/" },
    { name: "Denot" },
  ],
  creator: "Megan Williams",
  publisher: "Denot",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: "Denot — Making. Marking. Meaning.",
    description: "We design and build carefully considered apps, websites, and digital worlds.",
    type: "website",
    siteName: "Denot",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Denot — Making. Marking. Meaning.",
    description: "We design and build carefully considered apps, websites, and digital worlds.",
    creator: "@denot",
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

// Structured data: ties denot.app to Megan Williams and Starboard Manifest
// for search engines without changing any visible copy.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://denot.app/#website",
      url: "https://denot.app/",
      name: "Denot",
      description:
        "AppCraft for the Strange — carefully considered apps, websites, and digital worlds.",
      publisher: { "@id": "https://denot.app/#organization" },
    },
    {
      "@type": "Organization",
      "@id": "https://denot.app/#organization",
      name: "Denot",
      url: "https://denot.app/",
      founder: { "@id": "https://denot.app/#megan-williams" },
      sameAs: ["https://github.com/guttermoon"],
    },
    {
      "@type": "Person",
      "@id": "https://denot.app/#megan-williams",
      name: "Megan Williams",
      alternateName: ["Mae Wills", "Megan Aileen Williams"],
      jobTitle: "Strategic Learning and Experience Designer",
      worksFor: { "@id": "https://denot.app/#organization" },
      url: "https://denot.app/",
      address: { "@type": "PostalAddress", addressLocality: "London" },
      sameAs: [
        "https://www.linkedin.com/in/maewills/",
        "https://the-dots.com/users/megan-aileen-williams-151848",
        "https://github.com/guttermoon",
        "https://www.starboardmanifest.com",
      ],
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://www.starboardmanifest.com/#app",
      name: "Starboard Manifest",
      url: "https://www.starboardmanifest.com",
      applicationCategory: "LifestyleApplication",
      operatingSystem: "iOS, Android, Web",
      author: { "@id": "https://denot.app/#megan-williams" },
      publisher: { "@id": "https://denot.app/#organization" },
    },
  ],
};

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
  modal,
}: {
  children: React.ReactNode;
  /** A case study opened over the current page (src/app/@modal). */
  modal: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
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
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <SmoothScroll>
          {children}
          {modal}
        </SmoothScroll>
        <AnalyticsProvider />
        <CookieConsent />
      </body>
    </html>
  );
}
