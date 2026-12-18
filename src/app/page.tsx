"use client";

import Link from "next/link";
import { useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import {
  ArrowRight,
  Check,
  EyeOff,
  Lock,
  ShieldCheck,
  Sliders,
  Sparkles,
} from "lucide-react";

export default function LandingPage() {
  const [waitEmail, setWaitEmail] = useState("");
  const [waitCity, setWaitCity] = useState("Paris");
  const [waitStatus, setWaitStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submitWaitlist(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setWaitStatus(null);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: waitEmail, city: waitCity }),
      });
      const data = await res.json();
      setWaitStatus(data.message || data.error || "Enregistré.");
      if (res.ok) setWaitEmail("");
    } catch {
      setWaitStatus("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#151515]">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#F8F7F4]/95 backdrop-blur border-b border-[#E9E7E2]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <NoBluffLogo size="md" showTagline />

          <div className="flex items-center gap-3">
            <a
              href="#concept"
              className="hidden sm:inline-block text-sm font-medium text-[#292929] hover:text-[#151515]"
            >
              Découvrir le concept
            </a>
            <a
              href="#offres"
              className="hidden sm:inline-block text-sm font-medium text-[#292929] hover:text-[#151515]"
            >
              Offres
            </a>
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#151515] text-[#F8F7F4] text-sm font-medium hover:bg-[#292929] transition-colors"
            >
              <span>Rejoindre NO BLUFF</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E9E7E2] text-xs font-semibold tracking-wide uppercase text-[#292929]">
            <span className="w-2 h-2 rounded-full bg-[#F16C4B]" />
            <span>NO BLUFF · CARTE SUR TABLE · 18+</span>
          </div>

          <h1 className="font-display text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.06] text-[#151515]">
            Les rencontres sans faux-semblants.
          </h1>

          <p className="text-lg md:text-xl text-[#292929] max-w-2xl leading-relaxed">
            Tes attentes. Tes critères. Tes choix. Enfin une application où tout est plus clair.
            <span className="block mt-2 text-base text-[#777777]">
              Découvre les personnes avec lesquelles tes attentes peuvent réellement correspondre —
              avant même le premier message.
            </span>
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#F16C4B] text-white font-semibold text-sm hover:bg-[#DC5838] transition-colors"
            >
              <span>Rejoindre NO BLUFF</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#concept"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#151515] text-[#151515] font-semibold text-sm hover:bg-[#151515] hover:text-[#F8F7F4] transition-colors"
            >
              Découvrir le concept
            </a>
          </div>

          <div className="flex flex-wrap gap-6 pt-3 text-xs text-[#777777]">
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#1F7A53]" /> Profils structurés & vérifiés
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#1F7A53]" /> Compatibilité réciproque A ↔ B
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#1F7A53]" /> Privacy by design (RGPD)
            </span>
          </div>
        </div>

        {/* Illustrative Compatibility Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl bg-[#151515] text-[#F8F7F4] p-6 md:p-7 shadow-xl space-y-5 border border-[#292929]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#D9C6AC] font-semibold">
                Exemple illustratif — Données fictives
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#292929] text-[#F8F7F4]">
                Selfie vérifié
              </span>
            </div>

            <div className="flex items-baseline justify-between border-b border-[#292929] pb-4">
              <div>
                <div className="text-xs text-[#D9C6AC]">Votre compatibilité</div>
                <div className="font-display text-5xl font-extrabold tabular-nums text-white mt-1">
                  82 %
                </div>
              </div>
              <div className="text-right text-xs text-[#777777]">
                <div>Indice de complétude : 90 %</div>
                <div className="text-[#D9C6AC] mt-1">0 dealbreaker détecté</div>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              {[
                { label: "Intentions relationnelles", state: "Très compatibles", tone: "text-[#6EE7B7]" },
                { label: "Mode de vie", state: "Compatibles", tone: "text-[#F8F7F4]" },
                { label: "Préférences physiques", state: "Compatibles", tone: "text-[#F8F7F4]" },
                { label: "Projet familial", state: "À clarifier", tone: "text-[#FBBF24]" },
                { label: "Situation professionnelle", state: "Compatibles", tone: "text-[#F8F7F4]" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-xl bg-[#292929]/80 px-3.5 py-2.5"
                >
                  <span className="text-[#E9E7E2] text-xs md:text-sm">{row.label}</span>
                  <span className={`text-xs font-semibold ${row.tone}`}>{row.state}</span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#777777] leading-relaxed">
              Les informations non renseignées sont marquées « À clarifier » et ne sont jamais
              assimilées à des incompatibilités.
            </p>
          </div>
        </div>
      </section>

      {/* 3 Pillars */}
      <section id="concept" className="bg-white border-y border-[#E9E7E2] py-16">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F16C4B]">
              Le problème des rencontres classiques
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Moins de suppositions. Plus de compatibilité réelle.
            </h2>
            <p className="text-[#777777]">
              Les applications traditionnelles optimisent le volume de swipes et masquent les
              incompatibilités majeures jusqu&apos;à la rencontre. NO BLUFF inverse la logique.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-[#F8F7F4] border border-[#E9E7E2] p-6 space-y-3">
              <Sparkles className="w-6 h-6 text-[#F16C4B]" />
              <h3 className="font-display text-xl font-bold">1. Ce que tu es</h3>
              <p className="text-sm text-[#292929] leading-relaxed">
                Un profil éditorial complet façon prompts, enrichi de données structurées :
                intentions, mode de vie, caractéristiques physiques facultatives et distinction nette
                entre déclaratif et vérifié.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F7F4] border border-[#E9E7E2] p-6 space-y-3">
              <Sliders className="w-6 h-6 text-[#F16C4B]" />
              <h3 className="font-display text-xl font-bold">2. Ce que tu recherches</h3>
              <p className="text-sm text-[#292929] leading-relaxed">
                Définis chaque critère comme Souhaité, Préféré, Important ou Indispensable
                (Dealbreaker). Chacun assume ses préférences dans un cadre adulte, légal et
                respectueux.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F7F4] border border-[#E9E7E2] p-6 space-y-3">
              <ShieldCheck className="w-6 h-6 text-[#F16C4B]" />
              <h3 className="font-display text-xl font-bold">3. Votre compatibilité réelle</h3>
              <p className="text-sm text-[#292929] leading-relaxed">
                Le moteur calcule l&apos;alignement de A vers B ET de B vers A. Tu vois exactement
                où vos attentes convergent et ce qui reste à clarifier.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Safety */}
      <section className="max-w-6xl mx-auto px-4 py-16 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F16C4B]">
            Confidentialité & Règles non négociables
          </div>
          <h2 className="font-display text-3xl font-bold tracking-tight">
            La transparence ne veut pas dire tout exposer à tout le monde.
          </h2>
          <p className="text-sm text-[#292929] leading-relaxed">
            Tu maîtrises ce qui est public, ce qui n&apos;est visible qu&apos;après un match et ce
            qui reste strictement privé. Aucun achat ne permet jamais de contourner un refus ou un
            blocage.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white border border-[#E9E7E2] p-5 space-y-2">
            <Lock className="w-5 h-5 text-[#151515]" />
            <div className="font-semibold text-sm">Module intime chiffré</div>
            <p className="text-xs text-[#777777]">
              Strictement privé par défaut, séparé du profil public, protégé côté serveur.
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-[#E9E7E2] p-5 space-y-2">
            <EyeOff className="w-5 h-5 text-[#151515]" />
            <div className="font-semibold text-sm">Finances & mensurations au choix</div>
            <p className="text-xs text-[#777777]">
              Jamais obligatoires. Toujours clairement étiquetées déclaratives ou vérifiées.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="offres" className="bg-[#151515] text-[#F8F7F4] py-16">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F16C4B]">
              Modèle Freemium transparent
            </div>
            <h2 className="font-display text-3xl font-bold">
              Utilisable gratuitement. Plus de précision quand tu le souhaites.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Gratuit",
                price: "0 €",
                desc: "Pour créer un profil complet et rencontrer sur des bases claires.",
                features: [
                  "Profil structuré & prompts",
                  "Critères de recherche essentiels",
                  "Matching réciproque A ↔ B",
                  "10 likes ciblés / jour + messagerie",
                ],
                highlight: false,
              },
              {
                name: "Premium",
                price: "14,90 € / mois",
                desc: "Pour filtrer avec précision et analyser la compatibilité en détail.",
                features: [
                  "Filtres avancés & dealbreakers étendus",
                  "Analyse de compatibilité détaillée",
                  "50 likes / jour & voir tous les likes reçus",
                  "Historique étendu des profils passés",
                ],
                highlight: true,
              },
              {
                name: "Gold",
                price: "29,90 € / mois",
                desc: "Visibilité maîtrisée, coups de cœur et accompagnement prioritaire.",
                features: [
                  "Tous les avantages Premium",
                  "Boosts et Coups de cœur inclus",
                  "Outils de visibilité avancés",
                  "Support prioritaire",
                ],
                highlight: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl p-6 flex flex-col justify-between space-y-6 border ${
                  tier.highlight
                    ? "bg-[#292929] border-[#F16C4B]"
                    : "bg-[#1E1E1E] border-[#292929]"
                }`}
              >
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-[#D9C6AC]">{tier.name}</div>
                  <div className="font-display text-3xl font-extrabold tabular-nums">
                    {tier.price}
                  </div>
                  <p className="text-xs text-[#E9E7E2]/80">{tier.desc}</p>
                  <ul className="space-y-2 pt-3 text-xs text-[#E9E7E2]">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#F16C4B] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/auth"
                  className={`block text-center py-2.5 rounded-full text-xs font-semibold transition-colors ${
                    tier.highlight
                      ? "bg-[#F16C4B] text-white hover:bg-[#DC5838]"
                      : "bg-[#F8F7F4] text-[#151515] hover:bg-[#E9E7E2]"
                  }`}
                >
                  Commencer avec {tier.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + Waitlist */}
      <section className="max-w-6xl mx-auto px-4 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-bold">Questions fréquentes</h2>
          <div className="space-y-3">
            {[
              {
                q: "Les revenus ou mensurations sont-ils obligatoirement publics ?",
                a: "Jamais. Chaque champ est facultatif et tu choisis s'il est public, réservé aux matchs ou privé.",
              },
              {
                q: "Que se passe-t-il si je ne renseigne pas un critère ?",
                a: "Une information manquante n'est jamais considérée comme une incompatibilité. Elle est affichée comme « À clarifier ».",
              },
              {
                q: "Un Coup de cœur ou un abonnement garantit-il une réponse ?",
                a: "Non. Aucun paiement ne permet d'acheter l'attention ou le consentement d'une personne.",
              },
            ].map((item) => (
              <div key={item.q} className="rounded-2xl bg-white border border-[#E9E7E2] p-4">
                <div className="font-semibold text-sm">{item.q}</div>
                <p className="text-xs text-[#777777] mt-1 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-[#E9E7E2] p-6 md:p-8 space-y-4 self-start">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F16C4B]">
            Liste d&apos;attente locale
          </div>
          <h3 className="font-display text-2xl font-bold">
            Sois prévenu de l&apos;ouverture dans ta ville
          </h3>
          <p className="text-xs text-[#777777]">
            Nous ouvrons ville par ville pour garantir une vraie densité de profils compatibles.
          </p>
          <form onSubmit={submitWaitlist} className="space-y-3">
            <input
              type="email"
              required
              placeholder="ton.email@exemple.fr"
              value={waitEmail}
              onChange={(e) => setWaitEmail(e.target.value)}
              className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-4 py-2.5 text-sm outline-none focus:border-[#151515]"
            />
            <input
              type="text"
              placeholder="Ville (ex. Paris, Lyon)"
              value={waitCity}
              onChange={(e) => setWaitCity(e.target.value)}
              className="w-full rounded-xl border border-[#E9E7E2] bg-[#F8F7F4] px-4 py-2.5 text-sm outline-none focus:border-[#151515]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#151515] text-[#F8F7F4] py-3 text-sm font-semibold hover:bg-[#292929] transition-colors cursor-pointer"
            >
              {submitting ? "Enregistrement..." : "Rejoindre la liste d'attente"}
            </button>
          </form>
          {waitStatus && <p className="text-xs font-medium text-[#1F7A53]">{waitStatus}</p>}
        </div>
      </section>
    </div>
  );
}
