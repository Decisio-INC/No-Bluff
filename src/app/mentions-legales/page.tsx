import type { Metadata } from "next";
import Link from "next/link";
import { NoBluffLogo } from "@/components/NoBluffLogo";

export const metadata: Metadata = {
  title: "Mentions légales — NO BLUFF",
  description: "Mentions légales et informations éditeur de l'application de rencontre NO BLUFF.",
  alternates: { canonical: "/mentions-legales" },
};

export default function MentionsLegalesPage() {
  return (
    <main className="min-h-screen bg-white text-[#111111] px-4 py-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="flex items-center justify-between border-b border-[#E3E6EC] pb-6">
          <Link href="/">
            <NoBluffLogo size="md" showTagline />
          </Link>
          <Link href="/" className="text-xs font-semibold text-[#1B4BFF] hover:underline">
            ← Retour à l&apos;accueil
          </Link>
        </div>

        <h1 className="font-editorial text-4xl font-medium">Mentions légales</h1>

        <section className="space-y-6 text-sm text-[#2E3138] leading-relaxed">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">Éditeur du service</h2>
            <p>
              <strong>NO BLUFF</strong> — Plateforme de rencontre et de compatibilité relationnelle
              éditée dans le cadre du projet Decisio / FutureVision (version de démonstration).
              Contact support : <code>support@nobluff.fr</code>.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">Hébergement</h2>
            <p>
              Interface web hébergée sur l&apos;infrastructure cloud Vercel Inc. (440 N Barranca Ave
              #4133, Covina, CA 91723, États-Unis), avec cible de stockage des données de
              production en Union européenne.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">Accès réservé</h2>
            <p>
              L&apos;accès au service NO BLUFF est strictement réservé aux personnes physiques
              majeures (18 ans révolus).
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
