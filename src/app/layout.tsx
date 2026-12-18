import type { Metadata, Viewport } from "next";
import { Inter, Manrope, Newsreader } from "next/font/google";
import { CookieConsentBanner } from "@/components/CookieConsentBanner";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600"],
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://no-bluff.vercel.app";

export const viewport: Viewport = {
  themeColor: "#111111",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "NO BLUFF",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NO BLUFF",
  },
  title: {
    default: "NO BLUFF — On arrête de faire semblant. Rencontres & compatibilité réciproque.",
    template: "%s | NO BLUFF",
  },
  description:
    "L'application de rencontre qui assume vos critères sans faux-semblants. Attentes explicites, confidentialité maîtrisée (RGPD) et compatibilité réciproque A ↔ B.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: siteUrl,
    siteName: "NO BLUFF",
    title: "NO BLUFF — On arrête de faire semblant.",
    description:
      "Tes critères. Tes envies. Tes attentes. Sur la table. Découvre les profils compatibles dans les deux sens.",
  },
  twitter: {
    card: "summary_large_image",
    title: "NO BLUFF — On arrête de faire semblant.",
    description:
      "Carte sur table. L'application de rencontre fondée sur les attentes explicites et la compatibilité réciproque.",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/logo-no-bluff.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${manrope.variable} ${inter.variable} ${newsreader.variable}`}
    >
      <body className="min-h-screen bg-white text-[#111111]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#1B4BFF] focus:text-white focus:text-xs focus:font-bold"
        >
          Aller au contenu principal
        </a>
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
