"use client";

import Link from "next/link";
import { useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import { ParallaxLayer } from "@/components/ParallaxLayer";
import {
  ArrowRight,
  Check,
  ChevronDown,
  EyeOff,
  Lock,
  QrCode,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

const INTERACTIVE_SCENARIOS = [
  {
    id: "serious",
    tab: "Relation sérieuse",
    name: "Camille & Lucas",
    city: "Paris · 4 km",
    photo: "/images/profiles/lucas.jpg",
    score: 91,
    completeness: 93,
    dealbreakers: 0,
    dimensions: [
      { label: "Intentions", state: "Très compatibles", pct: 96, tone: "text-[#34D399]" },
      { label: "Projet familial", state: "Très compatibles", pct: 92, tone: "text-[#34D399]" },
      { label: "Mode de vie", state: "Compatibles", pct: 86, tone: "text-white" },
      { label: "Préférences physiques", state: "Compatibles", pct: 88, tone: "text-white" },
    ],
    quote: "« On arrête de découvrir les incompatibilités au troisième rendez-vous. »",
  },
  {
    id: "partial",
    tab: "À clarifier",
    name: "Camille & Thomas",
    city: "Boulogne · 6 km",
    photo: "/images/profiles/thomas.jpg",
    score: 79,
    completeness: 84,
    dealbreakers: 0,
    dimensions: [
      { label: "Intentions", state: "Très compatibles", pct: 100, tone: "text-[#34D399]" },
      { label: "Projet familial", state: "Très compatibles", pct: 100, tone: "text-[#34D399]" },
      { label: "Valeurs & rythme", state: "À clarifier", pct: null, tone: "text-[#FBBF24]" },
      { label: "Proximité géographique", state: "Compatibles", pct: 88, tone: "text-white" },
    ],
    quote: "« Pas de pourcentage magique : ce qui n'est pas renseigné reste à clarifier. »",
  },
  {
    id: "nonexcl",
    tab: "Non-exclusif",
    name: "Inès & Marc",
    city: "Haut-Marais · 5 km",
    photo: "/images/profiles/ines.jpg",
    score: 34,
    completeness: 85,
    dealbreakers: 1,
    dimensions: [
      { label: "Intentions", state: "Écart notable", pct: 18, tone: "text-[#F87171]" },
      { label: "Exclusivité", state: "Dealbreaker mutuel", pct: 10, tone: "text-[#F87171]" },
      { label: "Mode de vie", state: "Compatibles", pct: 76, tone: "text-white" },
      { label: "Centres d'intérêt", state: "Compatibles", pct: 72, tone: "text-white" },
    ],
    quote: "« Tu ne veux pas la même chose ? Autant le savoir avant le premier café. »",
  },
];

const CAMPAIGN_SLIDES = [
  {
    tag: "Campagne 1 · Le physique",
    headline: "LE PHYSIQUE COMPTE ? ARRÊTE DE DIRE LE CONTRAIRE.",
    body: "Tu as une préférence pour une taille, une silhouette ou une morphologie ? Tu peux l'exprimer. Tu ne veux pas communiquer tes mensurations ? Tu gardes le contrôle. Ici, on ne te demande pas de prétendre que le physique ne compte jamais.",
    image: "/images/profiles/camille.jpg",
    caption: "Le prince charmant n'existe peut-être pas. Tes critères, si.",
  },
  {
    tag: "Campagne 2 · L'argent",
    headline: "TU VEUX SAVOIR COMBIEN IL GAGNE ? ET ALORS ?",
    body: "Revenus, profession, ambition, stabilité, projet professionnel. Tu recherches une situation financière particulière ? Tu peux le préciser. Tu préfères ne pas afficher tes revenus ? C'est ton choix. Avoir des attentes financières n'est pas juger la valeur d'une personne.",
    image: "/images/profiles/soren.jpg",
    caption: "L'argent compte ? Parlons-en sans faux-semblants.",
  },
  {
    tag: "Campagne 3 · Les faux-semblants",
    headline: "3 RENDEZ-VOUS POUR DÉCOUVRIR QUE ÇA NE COLLE PAS ?",
    body: "Tu recherches une relation sérieuse ? Tu veux des enfants ou tu n'en veux pas ? Tu souhaites une relation exclusive ? Dis-le. Le but n'est pas de multiplier les matchs : c'est de multiplier les bonnes correspondances.",
    image: "/images/profiles/ines.jpg",
    caption: "On ne cherche pas à plaire à tout le monde. On cherche à correspondre.",
  },
];

const FAQS = [
  {
    q: "Est-ce que je dois afficher toutes mes mensurations ?",
    a: "Non. Tu peux renseigner des informations précises et choisir celles que tu souhaites partager.",
  },
  {
    q: "Est-ce que je dois afficher mes revenus ?",
    a: "Non. Les informations financières sont facultatives. Une donnée déclarée n'est pas automatiquement vérifiée.",
  },
  {
    q: "Est-ce que l'application est réservée aux personnes qui recherchent une relation sérieuse ?",
    a: "Non. Tu peux indiquer tes intentions, à condition de les exprimer clairement et de respecter celles des autres.",
  },
  {
    q: "Est-ce que je peux définir des critères physiques ?",
    a: "Oui. Tu peux préciser tes préférences et leur importance. Les autres utilisateurs gardent le contrôle sur leurs informations.",
  },
  {
    q: "Est-ce que la compatibilité garantit une relation ?",
    a: "Non. Elle aide à identifier les correspondances entre vos attentes. Une rencontre reste une rencontre entre deux personnes.",
  },
  {
    q: "Est-ce que mes informations intimes sont publiques ?",
    a: "Non. Les informations sensibles bénéficient de paramètres de confidentialité renforcés et ne sont jamais publiques par défaut.",
  },
];

export default function LandingPage() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const [waitEmail, setWaitEmail] = useState("");
  const [waitCity, setWaitCity] = useState("Paris");
  const [waitStatus, setWaitStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeScenario = INTERACTIVE_SCENARIOS[scenarioIdx];
  const activeSlide = CAMPAIGN_SLIDES[slideIdx];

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
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E3E6EC]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <NoBluffLogo size="md" showTagline />

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#2E3138]">
            <a href="#criteres" className="hover:text-[#1B4BFF] transition-colors">
              Tes critères
            </a>
            <a href="#campagnes" className="hover:text-[#1B4BFF] transition-colors">
              Physique & Argent
            </a>
            <a href="#compatibilite" className="hover:text-[#1B4BFF] transition-colors">
              Matching A ↔ B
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
              href="/rejoindre"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1B4BFF] text-white text-xs sm:text-sm font-bold hover:bg-[#103BE0] transition-colors"
            >
              <span>REJOINDRE NO BLUFF</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* 1. Hero — Frontal & Visuel avec Parallaxe */}
      <section className="relative min-h-[86vh] flex items-end overflow-hidden bg-[#111111]">
        <ParallaxLayer speed={-0.18} className="absolute inset-0 -top-12 -bottom-12">
          <img
            src="/images/hero-terrace.jpg"
            alt="Rencontre directe autour d'un café à Paris"
            className="w-full h-full object-cover object-center opacity-80"
          />
        </ParallaxLayer>
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-black/30" />

        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-5 text-white">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur text-xs font-bold tracking-wider uppercase text-white">
              <span className="w-2 h-2 rounded-full bg-[#1B4BFF]" />
              <span>CARTE SUR TABLE. PAS DE CINÉMA.</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-6xl md:text-7xl font-medium leading-[1.02] tracking-tight">
              ON ARRÊTE DE{" "}
              <span className="italic text-[#93C5FD]">FAIRE SEMBLANT.</span>
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-white max-w-2xl">
              Tu as des critères. Assume-les.
            </p>

            <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
              Tu regardes le physique ? Tu regardes les revenus ? Tu veux quelqu&apos;un de sportif,
              d&apos;ambitieux, de stable, de drôle, de sérieux ? Très bien. Mais pourquoi faire
              semblant que tout ça ne compte pas ?
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/rejoindre"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#1B4BFF] text-white font-bold text-sm hover:bg-[#103BE0] transition-all shadow-lg shadow-[#1B4BFF]/30"
              >
                <span>REJOINDRE NO BLUFF</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowDownloadModal(true)}
                className="inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-white text-[#111111] font-bold text-sm hover:bg-white/90 transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#1B4BFF]" />
                <span>Télécharger l&apos;app</span>
              </button>
            </div>

            <div className="text-xs font-medium text-white/70">
              Inscription gratuite. Réservé aux adultes (18+).
            </div>
          </div>

          <div className="lg:col-span-4 hidden lg:flex justify-end">
            <ParallaxLayer speed={0.14}>
              <div className="w-72 rounded-[28px] bg-white/95 backdrop-blur p-5 shadow-2xl space-y-3 text-[#111111]">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#1B4BFF]">
                  Tes critères existent. Autant les assumer.
                </div>
                <div className="flex items-center justify-between border-t border-[#E3E6EC] pt-3">
                  <span className="text-xs font-bold">Compatibilité réciproque</span>
                  <span className="text-lg font-extrabold text-[#0E9F6E] tabular-nums">91%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#ECEEF2] overflow-hidden">
                  <div className="h-full w-[91%] bg-[#0E9F6E] rounded-full" />
                </div>
                <p className="text-[11px] text-[#666B75]">
                  Moins de suppositions. Plus de transparence.
                </p>
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 2. Tu as des critères. On le sait. (Asymétrie Hinge + Parallaxe) */}
      <section id="criteres" className="max-w-6xl mx-auto px-4 py-24 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Juste de la clarté
            </div>
            <h2 className="font-editorial text-4xl md:text-5xl font-medium leading-[1.06] text-[#111111]">
              TU AS DES CRITÈRES. ON LE SAIT.
            </h2>
          </div>

          <div className="lg:col-span-2 hidden lg:flex justify-center pt-8">
            <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden="true">
              <path
                d="M12 14C28 18 46 32 54 56M54 56L42 50M54 56L58 43"
                stroke="#1B4BFF"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="lg:col-span-4 lg:pt-8 space-y-4">
            <p className="text-sm font-semibold text-[#111111] leading-relaxed">
              Tu veux connaître sa taille ? Sa silhouette ? Son mode de vie ? Et toi, tu veux
              savoir s&apos;il est ambitieux, stable, sportif, combien il gagne ou quel projet de
              vie il poursuit ?
            </p>
            <p className="text-xs text-[#666B75] leading-relaxed">
              Alors pourquoi tourner autour du pot ? Chez NO BLUFF, les critères ne sont pas un
              secret honteux. Pas de jugement. Pas de faux discours. Pas de promesses déguisées.
            </p>
          </div>
        </div>

        {/* 3 Blocs Piliers Frontaux + Image Parallaxe */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 overflow-hidden rounded-[32px] bg-[#F5F6F8]">
            <ParallaxLayer speed={-0.1}>
              <img
                src="/images/approach-courtyard.jpg"
                alt="Discussion sans détour à Paris"
                className="w-full aspect-[4/3] object-cover scale-105"
              />
            </ParallaxLayer>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 gap-4">
            <div className="rounded-[24px] bg-[#F5F6F8] p-6 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1B4BFF]">
                01 · Le physique compte ? Assume-le.
              </div>
              <p className="text-sm text-[#111111] font-medium leading-relaxed">
                Préférence pour une taille, une silhouette ou une morphologie ? Tu peux l&apos;exprimer.
                Tu ne veux pas communiquer tes mensurations ? Tu gardes le contrôle.
              </p>
            </div>

            <div className="rounded-[24px] bg-[#F5F6F8] p-6 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#1B4BFF]">
                02 · L&apos;argent compte ? Parlons-en.
              </div>
              <p className="text-sm text-[#111111] font-medium leading-relaxed">
                Revenus, profession, ambition, stabilité. Tu peux préciser tes attentes — ou masquer
                tes revenus. Avoir des attentes financières n&apos;est pas juger la valeur d&apos;une personne.
              </p>
            </div>

            <div className="rounded-[24px] bg-[#111111] text-white p-6 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#60A5FA]">
                03 · Fini les grandes surprises au 3e rendez-vous.
              </div>
              <p className="text-sm text-white/90 leading-relaxed">
                Relation sérieuse, enfants ou pas d&apos;enfants, exclusivité, mode de vie ou
                intimité : dis-le. Le but n&apos;est pas de multiplier les matchs, mais les bonnes
                correspondances.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Campagnes Clivantes — Carrousel éditorial sombre (Hinge style + Parallaxe) */}
      <section id="campagnes" className="bg-[#111111] text-white py-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-7">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
              {activeSlide.tag}
            </div>

            <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-[1.08] text-white">
              {activeSlide.headline}
            </h2>

            <p className="text-base text-white/80 leading-relaxed max-w-xl">
              {activeSlide.body}
            </p>

            <div className="text-xs font-semibold text-[#34D399]">{activeSlide.caption}</div>

            {/* 3-segment progress tablist */}
            <div className="grid grid-cols-3 gap-3 pt-3 max-w-md" role="tablist">
              {CAMPAIGN_SLIDES.map((sl, idx) => (
                <button
                  key={sl.tag}
                  type="button"
                  role="tab"
                  aria-selected={slideIdx === idx}
                  aria-label={sl.tag}
                  onClick={() => setSlideIdx(idx)}
                  className="py-3 cursor-pointer group text-left"
                >
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      slideIdx === idx
                        ? "bg-[#1B4BFF]"
                        : "bg-white/25 group-hover:bg-white/50"
                    }`}
                  />
                  <div className="text-[10px] font-bold uppercase tracking-wider text-white/55 mt-2 truncate">
                    {sl.tag.split("·")[1]?.trim()}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <ParallaxLayer speed={0.1}>
              <div className="rounded-[32px] overflow-hidden border border-white/10 shadow-2xl">
                <img
                  src={activeSlide.image}
                  alt={activeSlide.tag}
                  className="w-full aspect-[3/4] object-cover"
                />
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 4. Ton Profil. Tes Règles. + Simulateur de Matching Réciproque */}
      <section id="compatibilite" className="bg-[#F5F6F8] py-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Le matching qui regarde les deux côtés
            </div>
            <h2 className="font-editorial text-4xl font-medium leading-[1.08]">
              TON PROFIL. TES RÈGLES.
            </h2>
            <p className="text-sm text-[#2E3138] leading-relaxed">
              La transparence ne signifie pas que tu dois tout dévoiler. Elle signifie que tu
              n&apos;as plus besoin de jouer un rôle. Tu décides : ce que tu renseignes, ce que tu
              affiches, ce que tu gardes privé et ce qui est non négociable.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <ParallaxLayer speed={-0.12}>
                <div className="rounded-[24px] overflow-hidden bg-white border border-[#E3E6EC] shadow-md">
                  <img
                    src="/images/profiles/camille.jpg"
                    alt="Camille — profil démo"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-3 text-xs font-bold">Camille, 31 · Démo</div>
                </div>
              </ParallaxLayer>
              <ParallaxLayer speed={0.12} className="mt-8">
                <div className="rounded-[24px] overflow-hidden bg-white border border-[#E3E6EC] shadow-md">
                  <img
                    src={activeScenario.photo}
                    alt={activeScenario.name}
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-3 flex items-center justify-between text-xs font-bold">
                    <span>{activeScenario.tab}</span>
                    <span className="text-[#1B4BFF] tabular-nums">{activeScenario.score}%</span>
                  </div>
                </div>
              </ParallaxLayer>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="flex gap-1.5 p-1.5 rounded-full bg-white border border-[#E3E6EC]">
              {INTERACTIVE_SCENARIOS.map((sc, i) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioIdx(i)}
                  className={`flex-1 py-2.5 px-3 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    scenarioIdx === i
                      ? "bg-[#111111] text-white"
                      : "text-[#666B75] hover:text-[#111111]"
                  }`}
                >
                  {sc.tab}
                </button>
              ))}
            </div>

            <div className="rounded-[32px] bg-[#111111] text-white p-7 md:p-8 shadow-2xl space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold">{activeScenario.name}</div>
                  <div className="text-[11px] text-white/60">
                    {activeScenario.city} · Données fictives
                  </div>
                </div>
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/10">
                  Complétude {activeScenario.completeness}%
                </span>
              </div>

              <div className="space-y-2.5 border-b border-white/10 pb-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <div className="text-xs text-white/65">Compatibilité réciproque</div>
                    <div className="font-display text-5xl font-extrabold tabular-nums mt-0.5">
                      {activeScenario.score}%
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      activeScenario.dealbreakers > 0 ? "text-[#F87171]" : "text-[#34D399]"
                    }`}
                  >
                    {activeScenario.dealbreakers > 0
                      ? `${activeScenario.dealbreakers} dealbreaker détecté`
                      : "0 dealbreaker"}
                  </span>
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

              <p className="text-xs text-white/75 italic">{activeScenario.quote}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Rassurance & Règles non négociables */}
      <section className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <Lock className="w-6 h-6 text-[#1B4BFF]" />
          <h3 className="font-display font-bold text-base">Confidentialité maîtrisée</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Les préférences intimes sont chiffrées en AES-256-GCM, privées par défaut, et jamais
            interprétées comme un consentement.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <EyeOff className="w-6 h-6 text-[#111111]" />
          <h3 className="font-display font-bold text-base">Zéro humiliation, zéro notation</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            La provocation vise les faux-semblants, jamais la valeur des personnes. Aucun classement
            public des corps.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <ShieldCheck className="w-6 h-6 text-[#0E9F6E]" />
          <h3 className="font-display font-bold text-base">Déclaré ≠ Vérifié</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Une donnée déclarée n&apos;est jamais affichée comme vérifiée. Export et suppression
            RGPD en 1 clic.
          </p>
        </div>
      </section>

      {/* 6. Offres */}
      <section id="offres" className="bg-[#111111] text-white py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
              Tu veux du NO BLUFF ? Bienvenue.
            </div>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium">
              Utilisable gratuitement. Premium & Gold pour filtrer sans détour.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: "Gratuit",
                price: "0 €",
                desc: "Pour poser tes critères et matcher dans les deux sens.",
                features: [
                  "Profil structuré & prompts",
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
                  "Historique des passages",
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
                  href="/rejoindre"
                  className="block text-center py-3 rounded-full text-xs font-bold bg-white text-[#111111] hover:bg-white/90 transition-colors"
                >
                  CRÉER MON PROFIL
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ & Call to Action Final */}
      <section id="faq" className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <h2 className="font-editorial text-3xl font-medium">NO BLUFF — FAQ</h2>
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
            NO BLUFF. Tes critères. Tes choix. Ta liberté.
          </div>
          <h3 className="font-editorial text-3xl font-medium">
            Rejoins les premières personnes qui veulent remettre les choses à plat.
          </h3>
          <p className="text-xs text-white/70 leading-relaxed">
            Accède tout de suite à l&apos;application web mobile ou inscris-toi pour les sorties
            iOS / Android dans ta ville.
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
                href="/rejoindre"
                className="rounded-full bg-white text-[#111111] py-3.5 px-5 text-sm font-bold hover:bg-white/90 transition-colors"
              >
                REJOINDRE L&apos;APPLICATION
              </Link>
            </div>
          </form>
          {waitStatus && <p className="text-xs font-bold text-[#34D399]">{waitStatus}</p>}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#111111] text-white border-t border-white/10 py-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-6 text-xs text-white/65">
          <NoBluffLogo size="sm" darkSurface showTagline />
          <div className="flex flex-wrap gap-6 font-medium">
            <a href="#criteres" className="hover:text-white">
              Tes critères
            </a>
            <a href="#campagnes" className="hover:text-white">
              Physique & Argent
            </a>
            <a href="#offres" className="hover:text-white">
              Offres
            </a>
            <Link href="/rejoindre" className="hover:text-white">
              Rejoindre
            </Link>
          </div>
        </div>
      </footer>

      {/* Download / Mobile Access Modal */}
      {showDownloadModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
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
                NO BLUFF sur mobile (iOS / Android / Web)
              </h3>
              <p className="text-xs text-[#666B75] leading-relaxed">
                L&apos;application est prête dès maintenant sur mobile via la Web App installable, et
                les builds natifs App Store & Google Play arrivent en phase bêta locale.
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
              href="/rejoindre"
              className="block w-full text-center rounded-full bg-[#1B4BFF] text-white py-3.5 text-sm font-bold hover:bg-[#103BE0]"
            >
              Ouvrir l&apos;application maintenant →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
