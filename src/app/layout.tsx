import type { Metadata } from "next";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { CookieConsent } from "@/components/CookieConsent";
import { PostHogProvider } from "@/components/providers/PostHogProvider";

export const metadata: Metadata = {
  title: "Denot; AppCraft for the Strange",
  description:
    "Designing and building carefully considered apps, websites, and digital worlds. Where craft, atmosphere, and engineering meet.",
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
  ],
  authors: [{ name: "Denot" }],
  creator: "Denot",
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
  verification: {
    google: "your-google-verification-code",
  },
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
}: {
  children: React.ReactNode;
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
        <SmoothScroll>{children}</SmoothScroll>
        <PostHogProvider />
        <CookieConsent />
      </body>
    </html>
  );
}
