import type { Metadata } from "next";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";

export const metadata: Metadata = {
  title: "Denot — Making. Marking. Meaning.",
  description:
    "We design and build carefully considered apps, websites, and digital worlds — where craft, atmosphere, and engineering meet.",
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
  openGraph: {
    title: "Denot — Making. Marking. Meaning.",
    description: "We design and build carefully considered apps, websites, and digital worlds.",
    type: "website",
    siteName: "Denot",
  },
  twitter: {
    card: "summary_large_image",
    title: "Denot — Making. Marking. Meaning.",
    description: "We design and build carefully considered apps, websites, and digital worlds.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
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
      </body>
    </html>
  );
}
