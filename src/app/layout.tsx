import type { Metadata } from "next";
import { Inter, Manrope, Newsreader } from "next/font/google";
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

export const metadata: Metadata = {
  title: "NO BLUFF — CARTE SUR TABLE. Les rencontres sans faux-semblants.",
  description:
    "L'application de rencontre où les attentes sont aussi claires que les profils. Transparence maîtrisée, préférences explicites et compatibilité réciproque.",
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
      <body className="min-h-screen bg-white text-[#111111]">{children}</body>
    </html>
  );
}
