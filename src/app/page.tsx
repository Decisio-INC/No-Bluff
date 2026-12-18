"use client";

import Link from "next/link";
import { useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import {
  ArrowRight,
  Check,
  ChevronDown,
  EyeOff,
  Lock,
  QrCode,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";

const INTERACTIVE_SCENARIOS = [
  {
    id: "serious",
    tab: "Relation sérieuse",
    name: "Camille & Lucas",
    city: "Paris · 4 km",
    score: 91,
    completeness: 93,
    dealbreakers: 0,
    dimensions: [
      { label: "Intentions relationnelles", state: "Très compatibles", pct: 96, tone: "text-[#34D399]" },
      { label: "Projet familial", state: "Très compatibles", pct: 92, tone: "text-[#34D399]" },
      { label: "Mode de vie", state: "Compatibles", pct: 86, tone: "text-white" },
      { label: "Préférences physiques", state: "Compatibles", pct: 88, tone: "text-white" },
    ],
    quote: "« Je cherche une relation exclusive à Paris avec un vrai projet de vie. »",
  },
  {
    id: "partial",
    tab: "À clarifier",
    name: "Camille & Marc",
    city: "Paris 15e · 6 km",
    score: 68,
    completeness: 52,
    dealbreakers: 0,
    dimensions: [
      { label: "Intentions relationnelles", state: "Compatibles", pct: 74, tone: "text-white" },
      { label: "Projet familial", state: "À clarifier", pct: null, tone: "text-[#FBBF24]" },
      { label: "Mode de vie", state: "Compatibles", pct: 80, tone: "text-white" },
      { label: "Préférences physiques", state: "À clarifier", pct: null, tone: "text-[#FBBF24]" },
    ],
    quote: "« Une donnée manquante n'est jamais une incompatibilité : elle reste à clarifier. »",
  },
  {
    id: "nonexcl",
    tab: "Non-exclusif",
    name: "Inès & Thomas",
    city: "Haut-Marais · 5 km",
    score: 34,
    completeness: 85,
    dealbreakers: 1,
    dimensions: [
      { label: "Intentions relationnelles", state: "Écart notable", pct: 18, tone: "text-[#F87171]" },
      { label: "Exclusivité", state: "Dealbreaker mutuel", pct: 10, tone: "text-[#F87171]" },
      { label: "Mode de vie", state: "Compatibles", pct: 76, tone: "text-white" },
      { label: "Centres d'intérêt", state: "Compatibles", pct: 72, tone: "text-white" },
    ],
    quote: "« Vos attentes sur l'exclusivité ne correspondent pas — zéro temps perdu. »",
  },
];

const APPROACH_STEPS = [
  {
    id: "prompts",
    num: "01",
    title: "Des profils qui disent vraiment quelque chose",
    desc: "Au-delà des photos : prompts éditoriaux, notes vocales, intentions relationnelles et distinction nette entre déclaratif et vérifié.",
    previewTitle: "Prompt · Transparence",
    previewBody:
      "« Une chose que je préfère clarifier dès le départ : je construis un projet sur Paris et je veux avancer sans ambiguïté. »",
    badge: "Selfie vérifié",
  },
  {
    id: "criteria",
    num: "02",
    title: "Des attentes assumées, sans jugement",
    desc: "Définis chaque critère comme Souhaité, Préféré, Important ou Indispensable (Dealbreaker). Chacun assume ses préférences dans un cadre adulte.",
    previewTitle: "Critère · Projet familial",
    previewBody:
      "Importance réglée sur « Indispensable ». Si l'autre personne n'a pas renseigné le champ, il apparaît « À clarifier », jamais bloqué à tort.",
    badge: "Dealbreakers explicites",
  },
  {
    id: "reciprocal",
    num: "03",
    title: "Une compatibilité calculée dans les deux sens",
    desc: "NO BLUFF ne calcule pas seulement si A plaît à B, mais si B correspond aussi aux attentes de A — avec un score détaillé par dimension.",
    previewTitle: "Score mutuel A ↔ B",
    previewBody:
      "Toi → Profil : 91% · Profil → Toi : 89% → Indice réciproque 90%. Vous savez tout de suite pourquoi vous matchez.",
    badge: "Algorithme transparent",
  },
  {
    id: "privacy",
    num: "04",
    title: "Transparence maîtrisée & Privacy by Design",
    desc: "Tu décides champ par champ ce qui est public, visible après un match ou chiffré en privé. Aucun paiement ne contourne jamais un refus.",
    previewTitle: "Contrôle granulaire",
    previewBody:
      "Revenus déclaratifs masqués par défaut · Module intime chiffré AES-256-GCM · Export et suppression RGPD en 1 clic.",
    badge: "RGPD natif",
  },
];

const FAQS = [
  {
    q: "Les revenus ou mensurations sont-ils obligatoirement publics ?",
    a: "Jamais. Chaque champ est facultatif et tu contrôles s'il est public, visible uniquement après match ou strictement privé.",
  },
  {
    q: "Que se passe-t-il si une information n'est pas renseignée ?",
    a: "Une donnée absente n'est jamais assimilée à une incompatibilité ou un dealbreaker. Elle est affichée comme « À clarifier ».",
  },
  {
    q: "Comment accéder à l'application sur mobile dès aujourd'hui ?",
    a: "L'application web mobile-first est déjà 100 % fonctionnelle sur iOS, Android et ordinateur (installable sur l'écran d'accueil), et la liste d'attente prépare le déploiement natif App Store / Google Play.",
  },
  {
    q: "Un Coup de cœur ou abonnement garantit-il une réponse ?",
    a: "Non. Aucun paiement ne permet d'acheter l'attention, la réponse ou le consentement d'une autre personne.",
  },
];

export default function LandingPage() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [approachIdx, setApproachIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const [waitEmail, setWaitEmail] = useState("");
  const [waitCity, setWaitCity] = useState("Paris");
  const [waitStatus, setWaitStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeScenario = INTERACTIVE_SCENARIOS[scenarioIdx];
  const activeApproach = APPROACH_STEPS[approachIdx];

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
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E3E6EC]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <NoBluffLogo size="md" showTagline />

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#2E3138]">
            <a href="#approche" className="hover:text-[#1B4BFF] transition-colors">
              Notre approche
            </a>
            <a href="#compatibilite" className="hover:text-[#1B4BFF] transition-colors">
              Compatibilité
            </a>
            <a href="#offres" className="hover:text-[#1B4BFF] transition-colors">
              Offres
            </a>
            <a href="#faq" className="hover:text-[#1B4BFF] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowDownloadModal(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] text-[#111111] text-xs font-bold transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#1B4BFF]" />
              <span>Télécharger</span>
            </button>
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1B4BFF] text-white text-xs sm:text-sm font-bold hover:bg-[#103BE0] transition-colors"
            >
              <span>Ouvrir l&apos;app</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Hinge editorial momentum + Bumble clean punch) */}
      <section className="max-w-6xl mx-auto px-4 pt-12 pb-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EEF2FF] text-xs font-bold tracking-wide uppercase text-[#1B4BFF]">
            <span className="w-2 h-2 rounded-full bg-[#1B4BFF]" />
            <span>CARTE SUR TABLE · ADULTES 18+</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-[-0.04em] leading-[1.03] text-[#111111]">
            L&apos;app de rencontre conçue pour{" "}
            <span className="text-[#1B4BFF]">savoir tout de suite.</span>
          </h1>

          <p className="text-lg md:text-xl text-[#2E3138] max-w-2xl leading-relaxed">
            Les rencontres sans faux-semblants. Tes attentes, tes critères et votre compatibilité
            réciproque calculée dans les deux sens — avant même le premier café.
          </p>

          {/* App Download + Launch CTA Bar */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#1B4BFF] text-white font-bold text-sm hover:bg-[#103BE0] transition-all shadow-lg shadow-[#1B4BFF]/20"
            >
              <span>Rejoindre NO BLUFF</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => setShowDownloadModal(true)}
              className="inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-[#111111] text-white font-bold text-sm hover:bg-[#2E3138] transition-colors cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#60A5FA]" />
              <span>Télécharger (iOS / Android / Web)</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-xs font-semibold text-[#666B75]">
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#0E9F6E]" /> Compatibilité A ↔ B explicite
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#0E9F6E]" /> Utilisable gratuitement
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#0E9F6E]" /> Privacy by design (RGPD)
            </span>
          </div>
        </div>

        {/* Interactive Live Compatibility Simulator */}
        <div id="compatibilite" className="lg:col-span-5 space-y-3">
          <div className="flex gap-1.5 p-1.5 rounded-full bg-[#F5F6F8] border border-[#E3E6EC]">
            {INTERACTIVE_SCENARIOS.map((sc, i) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioIdx(i)}
                className={`flex-1 py-2 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  scenarioIdx === i
                    ? "bg-[#111111] text-white shadow-xs"
                    : "text-[#666B75] hover:text-[#111111]"
                }`}
              >
                {sc.tab}
              </button>
            ))}
          </div>

          <div className="rounded-[32px] bg-[#111111] text-white p-6 md:p-7 shadow-2xl space-y-5 transition-all">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-white">{activeScenario.name}</div>
                <div className="text-[11px] text-white/60">{activeScenario.city} · Démo</div>
              </div>
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/10 text-white">
                Complétude {activeScenario.completeness}%
              </span>
            </div>

            <div className="space-y-2.5 border-b border-white/10 pb-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <div className="text-xs text-white/65">Votre compatibilité</div>
                  <div className="font-display text-5xl font-extrabold tabular-nums text-white mt-0.5">
                    {activeScenario.score}%
                  </div>
                </div>
                <div className="text-right text-xs">
                  <span
                    className={`font-bold ${
                      activeScenario.dealbreakers > 0 ? "text-[#F87171]" : "text-[#34D399]"
                    }`}
                  >
                    {activeScenario.dealbreakers > 0
                      ? `${activeScenario.dealbreakers} dealbreaker détecté`
                      : "0 dealbreaker"}
                  </span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    activeScenario.score >= 80
                      ? "bg-[#0E9F6E]"
                      : activeScenario.score >= 60
                        ? "bg-[#1B4BFF]"
                        : "bg-[#F87171]"
                  }`}
                  style={{ width: `${activeScenario.score}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              {activeScenario.dimensions.map((d) => (
                <div
                  key={d.label}
                  className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-2.5 text-xs"
                >
                  <span className="text-white/85">{d.label}</span>
                  <span className={`font-bold tabular-nums ${d.tone}`}>
                    {d.state} {d.pct !== null ? `· ${d.pct}%` : ""}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs text-white/75 italic leading-relaxed">{activeScenario.quote}</p>
          </div>
        </div>
      </section>

      {/* Brand Manifesto Strip */}
      <div className="border-y border-[#E3E6EC] bg-[#F5F6F8] py-4 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4 text-xs font-bold uppercase tracking-[0.16em] text-[#666B75]">
          <span>01 · Carte sur table</span>
          <span className="text-[#1B4BFF]">02 · Compatibilité A ↔ B</span>
          <span>03 · Déclaré ≠ Vérifié</span>
          <span className="text-[#111111]">04 · Privacy by design</span>
        </div>
      </div>

      {/* Interactive Story Section (Hinge-style multi-step showcase) */}
      <section id="approche" className="max-w-6xl mx-auto px-4 py-20 space-y-12">
        <div className="max-w-2xl space-y-3">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
            Notre approche
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight">
            Ce que tu es. Ce que tu recherches. Votre compatibilité réelle.
          </h2>
          <p className="text-[#666B75] text-base">
            La plupart des applications disent : « Découvre des personnes qui pourraient te plaire. »
            NO BLUFF dit : « Découvre celles avec lesquelles tes attentes correspondent. »
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            {APPROACH_STEPS.map((st, idx) => {
              const active = idx === approachIdx;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setApproachIdx(idx)}
                  className={`w-full text-left rounded-[24px] p-5 transition-all cursor-pointer border ${
                    active
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-[#F5F6F8] text-[#111111] border-transparent hover:border-[#E3E6EC]"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className={`font-display text-sm font-extrabold tabular-nums ${
                        active ? "text-[#60A5FA]" : "text-[#1B4BFF]"
                      }`}
                    >
                      {st.num}
                    </span>
                    <div className="space-y-1">
                      <div className="font-display text-base font-bold">{st.title}</div>
                      <p className={`text-xs leading-relaxed ${active ? "text-white/75" : "text-[#666B75]"}`}>
                        {st.desc}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Dynamic Preview Frame */}
          <div className="lg:col-span-6">
            <div className="rounded-[32px] bg-[#F5F6F8] border border-[#E3E6EC] p-7 md:p-10 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white text-[#1B4BFF] text-xs font-bold shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{activeApproach.badge}</span>
              </div>

              <div className="rounded-[24px] bg-white border border-[#E3E6EC] p-6 space-y-3 shadow-sm">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1B4BFF]">
                  {activeApproach.previewTitle}
                </div>
                <p className="font-display text-xl font-bold text-[#111111] leading-snug">
                  {activeApproach.previewBody}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-medium text-[#666B75]">
                  Étape {activeApproach.num} / 04
                </span>
                <Link
                  href="/auth"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1B4BFF] hover:underline"
                >
                  <span>Essayer dans l&apos;app</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Testimonials / Use-Cases */}
      <section className="bg-[#F5F6F8] py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
                Scénarios réels (exemples fictifs)
              </div>
              <h2 className="font-display text-3xl font-extrabold">
                Conçue pour les rencontres intentionnelles.
              </h2>
            </div>
            <Link
              href="/auth"
              className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-[#1B4BFF] transition-colors"
            >
              Tester avec les profils démo →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                tag: "Relation sérieuse",
                quote:
                  "« Plus besoin d'attendre le troisième rendez-vous pour savoir si l'autre veut des enfants ou une relation exclusive. »",
                author: "Camille, 31 ans · Paris",
              },
              {
                tag: "Transparence financière",
                quote:
                  "« Rien n'est public par défaut, mais quand la stabilité est importante pour les deux, on l'aborde avec respect et clarté. »",
                author: "Soren, 35 ans · Paris 16e",
              },
              {
                tag: "Relation non exclusive",
                quote:
                  "« Tout est posé honnêtement dès le profil. On ne se fait pas perdre de temps et chaque accord repose sur un consentement clair. »",
                author: "Inès, 29 ans · Haut-Marais",
              },
            ].map((story) => (
              <div
                key={story.author}
                className="rounded-[28px] bg-white border border-[#E3E6EC] p-7 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-3">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1B4BFF] text-[11px] font-bold">
                    {story.tag}
                  </span>
                  <p className="text-sm font-medium text-[#111111] leading-relaxed">
                    {story.quote}
                  </p>
                </div>
                <div className="text-xs font-bold text-[#666B75]">{story.author}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Privacy & Non-Negotiables */}
      <section className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-[28px] border border-[#E3E6EC] p-6 space-y-3">
          <Lock className="w-6 h-6 text-[#1B4BFF]" />
          <h3 className="font-display font-bold text-base">Module intime chiffré</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Chiffrement AES-256-GCM, privé par défaut, jamais utilisé comme consentement ni exposé
            dans les API publiques.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-6 space-y-3">
          <EyeOff className="w-6 h-6 text-[#111111]" />
          <h3 className="font-display font-bold text-base">Aucun classement physique</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Pas de score de beauté, aucune mensuration obligatoire et contrôle granulaire de chaque
            champ.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-6 space-y-3">
          <ShieldCheck className="w-6 h-6 text-[#0E9F6E]" />
          <h3 className="font-display font-bold text-base">Contrôle de majorité 18+</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Blocage irréversible, modération des commentaires initiaux, export et suppression RGPD en
            1 clic.
          </p>
        </div>
      </section>

      {/* Pricing */}
      <section id="offres" className="bg-[#111111] text-white py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
              Offres transparentes
            </div>
            <h2 className="font-display text-3xl md:text-4xl font-extrabold">
              Gratuit pour rencontrer. Premium & Gold pour filtrer plus finement.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Gratuit",
                price: "0 €",
                desc: "Profil structuré, matching réciproque et messagerie sans mur artificiel.",
                features: [
                  "Profil complet & prompts",
                  "Critères essentiels & dealbreakers",
                  "Matching réciproque A ↔ B",
                  "10 likes ciblés / jour + chat",
                ],
                highlight: false,
              },
              {
                name: "Premium",
                price: "14,90 € / mois",
                desc: "Filtres avancés et analyse détaillée par dimension.",
                features: [
                  "Filtre de compatibilité min (%)",
                  "Analyse complète des 8 dimensions",
                  "50 likes / jour & voir tous les likes",
                  "Historique étendu des passages",
                ],
                highlight: true,
              },
              {
                name: "Gold",
                price: "29,90 € / mois",
                desc: "Visibilité maîtrisée, coups de cœur et support prioritaire.",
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
                className={`rounded-[28px] p-7 flex flex-col justify-between space-y-6 border ${
                  tier.highlight
                    ? "bg-[#1B4BFF] border-[#1B4BFF] text-white"
                    : "bg-white/5 border-white/10 text-white"
                }`}
              >
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                    {tier.name}
                  </div>
                  <div className="font-display text-3xl font-extrabold tabular-nums">
                    {tier.price}
                  </div>
                  <p className="text-xs opacity-85">{tier.desc}</p>
                  <ul className="space-y-2.5 pt-3 text-xs">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/auth"
                  className="block text-center py-3 rounded-full text-xs font-bold bg-white text-[#111111] hover:bg-white/90 transition-colors"
                >
                  Démarrer avec {tier.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + Download / Waitlist */}
      <section id="faq" className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <h2 className="font-display text-2xl font-extrabold">Questions fréquentes</h2>
          <div className="space-y-2.5">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl bg-[#F5F6F8] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full flex items-center justify-between gap-3 p-5 text-left font-bold text-sm cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        open ? "rotate-180 text-[#1B4BFF]" : ""
                      }`}
                    />
                  </button>
                  {open && (
                    <p className="px-5 pb-5 text-xs text-[#666B75] leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-[28px] bg-[#111111] text-white p-7 md:p-9 space-y-5 self-start">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
            Téléchargement & Bêta locale
          </div>
          <h3 className="font-display text-2xl font-extrabold">
            Reçois l&apos;accès iOS / Android ou teste la Web App maintenant
          </h3>
          <p className="text-xs text-white/70 leading-relaxed">
            Nous déployons ville par ville pour garantir la densité locale. Inscris ton e-mail pour
            les versions natives, ou lance immédiatement l&apos;application web mobile.
          </p>
          <form onSubmit={submitWaitlist} className="space-y-3">
            <input
              type="email"
              required
              placeholder="ton.email@exemple.fr"
              value={waitEmail}
              onChange={(e) => setWaitEmail(e.target.value)}
              className="w-full rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:border-[#1B4BFF]"
            />
            <input
              type="text"
              placeholder="Ville (ex. Paris, Lyon)"
              value={waitCity}
              onChange={(e) => setWaitCity(e.target.value)}
              className="w-full rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:border-[#1B4BFF]"
            />
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-full bg-[#1B4BFF] text-white py-3.5 px-5 text-sm font-bold hover:bg-[#103BE0] transition-colors cursor-pointer"
              >
                {submitting ? "Enregistrement..." : "M'avertir sur iOS / Android"}
              </button>
              <Link
                href="/auth"
                className="rounded-full bg-white text-[#111111] py-3.5 px-5 text-sm font-bold hover:bg-white/90 transition-colors"
              >
                Ouvrir Web App →
              </Link>
            </div>
          </form>
          {waitStatus && <p className="text-xs font-bold text-[#34D399]">{waitStatus}</p>}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E3E6EC] py-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#666B75]">
          <NoBluffLogo size="sm" />
          <div className="flex flex-wrap gap-6 font-medium">
            <span>NO BLUFF · CARTE SUR TABLE</span>
            <Link href="/auth" className="hover:text-[#111111]">
              Accès application
            </Link>
            <a href="#offres" className="hover:text-[#111111]">
              Tarifs
            </a>
          </div>
        </div>
      </footer>

      {/* Download / Mobile Access Modal */}
      {showDownloadModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[32px] bg-white p-7 space-y-5 border border-[#E3E6EC]">
            <div className="flex items-center justify-between">
              <NoBluffLogo size="sm" />
              <button
                type="button"
                onClick={() => setShowDownloadModal(false)}
                className="p-1.5 rounded-full bg-[#F5F6F8] text-[#666B75] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xl font-extrabold">
                Utiliser NO BLUFF sur mobile
              </h3>
              <p className="text-xs text-[#666B75] leading-relaxed">
                L&apos;application est déjà opérationnelle en Web App mobile-first (ajoutable sur
                l&apos;écran d&apos;accueil iOS et Android). Les builds natifs App Store & Google
                Play arrivent en phase bêta locale.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a
                href="#faq"
                onClick={() => setShowDownloadModal(false)}
                className="rounded-2xl bg-[#F5F6F8] p-4 text-center hover:bg-[#EEF2FF] transition-colors"
              >
                <div className="text-xs font-bold text-[#111111]">App Store (iOS)</div>
                <div className="text-[11px] text-[#1B4BFF] font-semibold mt-0.5">
                  Rejoindre la bêta →
                </div>
              </a>
              <a
                href="#faq"
                onClick={() => setShowDownloadModal(false)}
                className="rounded-2xl bg-[#F5F6F8] p-4 text-center hover:bg-[#EEF2FF] transition-colors"
              >
                <div className="text-xs font-bold text-[#111111]">Google Play</div>
                <div className="text-[11px] text-[#1B4BFF] font-semibold mt-0.5">
                  Rejoindre la bêta →
                </div>
              </a>
            </div>

            <Link
              href="/auth"
              className="block w-full text-center rounded-full bg-[#1B4BFF] text-white py-3.5 text-sm font-bold hover:bg-[#103BE0]"
            >
              Lancer l&apos;application maintenant →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
