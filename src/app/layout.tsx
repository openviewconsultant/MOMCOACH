import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, Montserrat } from "next/font/google";
import SiteChromeServer from "@/components/layout/SiteChromeServer";
import { CookieBanner } from "@/components/analytics/CookieBanner";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { SITE_NAME, SITE_URL, DEFAULT_OG_IMAGE } from "@/lib/seo";
import "./globals.css";

// Headings/subheadings use Fraunces to match the live themomcoaching.com site.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

// The brand book lists Helvetica for general text, but the live
// themomcoaching.com site actually ships Montserrat — matching that so
// the site is consistent with what the business currently has published.
const montserrat = Montserrat({
  variable: "--font-inter",
  subsets: ["latin"],
});

const defaultTitle = "Coach de Sueño Infantil y Alimentación | The Mom Coach";
const defaultDescription =
  "Asesorías personalizadas de sueño infantil y alimentación complementaria para bebés y niños. Programas gentiles, sin métodos que impliquen dejar llorar, guiados por Denisse, consultora certificada.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: defaultTitle,
  description: defaultDescription,
  openGraph: {
    title: defaultTitle,
    description: defaultDescription,
    siteName: SITE_NAME,
    locale: "es_CO",
    type: "website",
    images: [{ url: DEFAULT_OG_IMAGE, width: 381, height: 381, alt: SITE_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: [DEFAULT_OG_IMAGE],
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#71b0b4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${fraunces.variable} ${montserrat.variable}`}>
      <head>
        <link rel="alternate" type="application/rss+xml" title="Blog de The Mom Coach" href="/blog/rss.xml" />
        <link rel="preconnect" href="https://app.cal.com" />
        <link rel="preconnect" href="https://cal.com" />
      </head>
      <body>
        <AnalyticsTracker />
        <SiteChromeServer>{children}</SiteChromeServer>
        <CookieBanner />
        <Analytics />
      </body>
    </html>
  );
}
