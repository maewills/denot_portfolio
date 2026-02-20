import type { Metadata } from "next";
import "./globals.css";
import { SmoothScroll } from "@/components/providers/SmoothScroll";

export const metadata: Metadata = {
  title: "Elias Vann — App Developer & Product Designer",
  description:
    "Building calm, focused apps with a playful macabre edge. Product-minded developer at the intersection of clarity and craft.",
  keywords: [
    "app developer",
    "product designer",
    "iOS developer",
    "React",
    "Next.js",
    "TypeScript",
    "SwiftUI",
    "animation",
    "GSAP",
  ],
  authors: [{ name: "Elias Vann" }],
  openGraph: {
    title: "Elias Vann — App Developer",
    description: "Building calm apps with teeth.",
    type: "website",
    siteName: "Elias Vann",
  },
  twitter: {
    card: "summary_large_image",
    title: "Elias Vann — App Developer",
    description: "Building calm apps with teeth.",
  },
  robots: {
    index: true,
    follow: true,
  },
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
