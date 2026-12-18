import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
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
    <html lang="fr" className={`${manrope.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-[#F8F7F4] text-[#151515]">{children}</body>
    </html>
  );
}
