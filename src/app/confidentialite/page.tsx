import type { Metadata } from "next";
import Link from "next/link";
import { NoBluffLogo } from "@/components/NoBluffLogo";

export const metadata: Metadata = {
  title: "Politique de confidentialité & RGPD — NO BLUFF",
  description:
    "Protection des données personnelles, minimisation, chiffrement du module intime et droits RGPD sur NO BLUFF.",
  alternates: { canonical: "/confidentialite" },
};

export default function ConfidentialitePage() {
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

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
            Privacy by Design · RGPD
          </div>
          <h1 className="font-editorial text-4xl font-medium">Politique de confidentialité</h1>
        </div>

        <section className="space-y-6 text-sm text-[#2E3138] leading-relaxed">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              1. Minimisation et contrôle volontaire
            </h2>
            <p>
              Aucun champ physique, financier ou intime n&apos;est obligatoire pour utiliser NO
              BLUFF. Chaque donnée peut être configurée comme publique, visible uniquement après un
              match ou strictement privée.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              2. Données particulières (Art. 9 RGPD)
            </h2>
            <p>
              Les préférences intimes sont isolées du profil public, chiffrées au niveau applicatif
              (AES-256-GCM) et soumises à un consentement explicite. Elles ne sont jamais transmises
              aux API d&apos;IA tierces, ni aux outils publicitaires, ni aux autres membres sans
              autorisation explicite.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              3. Cookies et mesure d&apos;audience
            </h2>
            <p>
              Un cookie de session strictement nécessaire (<code>nobluff_session</code>, HttpOnly)
              assure l&apos;authentification. Aucune mesure d&apos;audience non essentielle
              n&apos;est activée sans votre opt-in préalable via le bandeau de consentement.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              4. Vos droits (Export & Suppression)
            </h2>
            <p>
              Depuis <strong>Sécurité & Offres</strong> dans l&apos;application, vous pouvez à tout
              moment exporter l&apos;intégralité de vos données au format JSON ou supprimer
              définitivement votre compte en cascade.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
