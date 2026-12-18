import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Connexion & Inscription",
  robots: { index: false, follow: false },
};

export default function AuthSectionLayout({ children }: { children: React.ReactNode }) {
  return children;
}
