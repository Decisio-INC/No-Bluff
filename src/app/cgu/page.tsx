import type { Metadata } from "next";
import Link from "next/link";
import { NoBluffLogo } from "@/components/NoBluffLogo";

export const metadata: Metadata = {
  title: "Conditions Générales d'Utilisation & de Vente — NO BLUFF",
  description:
    "Règles d'utilisation, contrôle de majorité 18+, consentement et modalités d'abonnement NO BLUFF.",
  alternates: { canonical: "/cgu" },
};

export default function CguPage() {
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

        <h1 className="font-editorial text-4xl font-medium">
          Conditions Générales d&apos;Utilisation & de Vente
        </h1>

        <section className="space-y-6 text-sm text-[#2E3138] leading-relaxed">
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              1. Majorité et comportement respectueux
            </h2>
            <p>
              NO BLUFF est réservé aux personnes âgées de 18 ans et plus. Les insultes, le
              harcèlement, l&apos;usurpation d&apos;identité, les sollicitations sexuelles non
              consenties et les arnaques financières entraînent une suspension ou un bannissement.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              2. Abonnements et achats ponctuels
            </h2>
            <p>
              L&apos;offre de base est gratuite et utilisable sans limitation artificielle bloquante.
              Les formules Premium (14,90 €/mois) et Gold (29,90 €/mois) sont sans engagement long
              par défaut et résiliables à tout moment avant renouvellement. Aucun paiement ne
              garantit un match ou une réponse.
            </p>
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-base text-[#111111]">
              3. Information déclarée vs vérifiée
            </h2>
            <p>
              Les informations déclarées par les membres n&apos;engagent que leurs auteurs. Seuls les
              éléments explicitement marqués « Vérifié » ont fait l&apos;objet d&apos;un contrôle.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
