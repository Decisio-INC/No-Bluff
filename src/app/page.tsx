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
  Sparkles,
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
    name: "Camille & Thomas",
    city: "Boulogne · 6 km",
    photo: "/images/profiles/thomas.jpg",
    score: 79,
    completeness: 84,
    dealbreakers: 0,
    dimensions: [
      { label: "Intentions relationnelles", state: "Très compatibles", pct: 100, tone: "text-[#34D399]" },
      { label: "Projet familial", state: "Très compatibles", pct: 100, tone: "text-[#34D399]" },
      { label: "Valeurs & rythme", state: "À clarifier", pct: null, tone: "text-[#FBBF24]" },
      { label: "Proximité géographique", state: "Compatibles", pct: 88, tone: "text-white" },
    ],
    quote: "« Une donnée manquante n'est jamais une incompatibilité : elle reste à clarifier. »",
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
    desc: "Prompts éditoriaux, notes vocales, intentions relationnelles et distinction nette entre déclaratif et vérifié.",
    previewTitle: "Prompt · Transparence",
    previewBody:
      "« Une chose que je préfère clarifier dès le départ : je construis un projet sur Paris et je veux avancer sans ambiguïté. »",
    badge: "Selfie vérifié",
  },
  {
    id: "criteria",
    num: "02",
    title: "Des attentes assumées, sans jugement",
    desc: "Chaque critère est pondéré : Souhaité, Préféré, Important ou Indispensable (Dealbreaker).",
    previewTitle: "Critère · Projet familial",
    previewBody:
      "Importance réglée sur « Indispensable ». Si l'autre n'a pas encore renseigné ce point, il reste « À clarifier ».",
    badge: "Dealbreakers explicites",
  },
  {
    id: "reciprocal",
    num: "03",
    title: "Compatibilité calculée dans les deux sens",
    desc: "NO BLUFF croise tes attentes envers l'autre ET ses attentes envers toi pour afficher un indice clair.",
    previewTitle: "Score mutuel A ↔ B",
    previewBody:
      "Toi → Profil : 91% · Profil → Toi : 89% → Indice réciproque 90%. Vous savez tout de suite pourquoi vous matchez.",
    badge: "Algorithme transparent",
  },
  {
    id: "privacy",
    num: "04",
    title: "Transparence maîtrisée & Privacy by Design",
    desc: "Tu choisis ce qui est public, visible après match ou chiffré en privé. Aucun paiement ne contourne un refus.",
    previewTitle: "Contrôle granulaire",
    previewBody:
      "Finances masquées par défaut · Module intime chiffré AES-256-GCM · Export et suppression RGPD en 1 clic.",
    badge: "RGPD natif",
  },
];

const TESTIMONIAL_STORIES = [
  {
    tag: "Relation sérieuse · Paris",
    quote:
      "« Plus besoin d'attendre le troisième rendez-vous pour savoir si l'autre veut des enfants ou une relation exclusive. On part sur des bases saines dès le premier café. »",
    author: "Camille, 31 ans · Architecte d'intérieur (profil démo)",
    image: "/images/profiles/camille.jpg",
  },
  {
    tag: "Stabilité & Clarté · Paris 16e",
    quote:
      "« Rien n'est affiché publiquement sans mon accord, mais quand la vision de vie et la stabilité comptent pour les deux, tout est posé avec respect et transparence. »",
    author: "Soren, 35 ans · Directeur financier (profil démo)",
    image: "/images/profiles/soren.jpg",
  },
  {
    tag: "Non-exclusivité assumée · Le Marais",
    quote:
      "« Tout est dit honnêtement dès la fiche. On ne fait perdre de temps à personne et chaque échange repose sur des limites claires et un consentement explicite. »",
    author: "Inès, 29 ans · Directrice artistique (profil démo)",
    image: "/images/profiles/ines.jpg",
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
    q: "Comment télécharger ou ouvrir NO BLUFF sur mobile ?",
    a: "L'application web mobile-first est déjà 100 % active sur iOS, Android et navigateur (installable sur écran d'accueil), et la liste d'attente prépare les sorties natives App Store / Google Play.",
  },
  {
    q: "Un Coup de cœur ou abonnement garantit-il une réponse ?",
    a: "Non. Aucun paiement ne permet d'acheter l'attention, la réponse ou le consentement d'une autre personne.",
  },
];

export default function LandingPage() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [approachIdx, setApproachIdx] = useState(0);
  const [storyIdx, setStoryIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const [waitEmail, setWaitEmail] = useState("");
  const [waitCity, setWaitCity] = useState("Paris");
  const [waitStatus, setWaitStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeScenario = INTERACTIVE_SCENARIOS[scenarioIdx];
  const activeApproach = APPROACH_STEPS[approachIdx];
  const activeStory = TESTIMONIAL_STORIES[storyIdx];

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
            <a href="#approche" className="hover:text-[#1B4BFF] transition-colors">
              Notre approche
            </a>
            <a href="#compatibilite" className="hover:text-[#1B4BFF] transition-colors">
              Compatibilité
            </a>
            <a href="#histoires" className="hover:text-[#1B4BFF] transition-colors">
              Témoignages
            </a>
            <a href="#offres" className="hover:text-[#1B4BFF] transition-colors">
              Offres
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

      {/* 1. Full-Bleed Editorial Parallax Hero (Hinge inspiration + NO BLUFF clarity) */}
      <section className="relative min-h-[84vh] flex items-end overflow-hidden bg-[#111111]">
        <ParallaxLayer speed={-0.18} className="absolute inset-0 -top-12 -bottom-12">
          <img
            src="/images/hero-terrace.jpg"
            alt="Rencontre authentique autour d'un café à Paris"
            className="w-full h-full object-cover object-center opacity-85"
          />
        </ParallaxLayer>
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/45 to-black/25" />

        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 py-14 md:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-6 text-white">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur text-xs font-bold tracking-wider uppercase text-white">
              <span className="w-2 h-2 rounded-full bg-[#1B4BFF]" />
              <span>NO BLUFF · CARTE SUR TABLE · 18+</span>
            </div>

            <h1 className="font-editorial text-4xl sm:text-6xl md:text-7xl font-medium leading-[1.03] tracking-tight">
              L&apos;app de rencontre conçue pour{" "}
              <span className="italic text-[#93C5FD]">ne plus perdre son temps.</span>
            </h1>

            <p className="text-base sm:text-lg text-white/85 max-w-2xl leading-relaxed">
              Ce que tu es. Ce que tu veux. Sans détour. Découvre les personnes avec lesquelles tes
              attentes correspondent réellement avant même le premier rendez-vous.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/auth"
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#1B4BFF] text-white font-bold text-sm hover:bg-[#103BE0] transition-all shadow-lg shadow-[#1B4BFF]/30"
              >
                <span>Rejoindre NO BLUFF</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowDownloadModal(true)}
                className="inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-white text-[#111111] font-bold text-sm hover:bg-white/90 transition-colors cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#1B4BFF]" />
                <span>Télécharger l&apos;application</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 hidden lg:flex justify-end">
            <ParallaxLayer speed={0.14}>
              <div className="w-64 rounded-[28px] bg-white/95 backdrop-blur p-4 shadow-2xl space-y-3 text-[#111111]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B4BFF]">
                    Match Réciproque
                  </span>
                  <span className="text-xs font-extrabold text-[#0E9F6E] tabular-nums">91%</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#ECEEF2] overflow-hidden">
                  <div className="h-full w-[91%] bg-[#0E9F6E] rounded-full" />
                </div>
                <div className="text-xs font-semibold text-[#2E3138]">
                  Intentions · Projet de vie · Mode de vie alignés dans les deux sens.
                </div>
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 2. Asymmetric Approach Section + Parallax Photo Layer (Hinge rhythm) */}
      <section id="approche" className="max-w-6xl mx-auto px-4 py-24 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Notre approche
            </div>
            <h2 className="font-editorial text-4xl md:text-5xl font-medium leading-[1.08] text-[#111111]">
              Dis ce que tu cherches. Découvre qui te correspond vraiment.
            </h2>
          </div>

          <div className="lg:col-span-2 hidden lg:flex justify-center pt-10">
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

          <div className="lg:col-span-4 lg:pt-12 space-y-5">
            <p className="text-sm text-[#2E3138] leading-relaxed">
              Les applications classiques montrent des visages en série et laissent les
              incompatibilités majeures apparaître trop tard. NO BLUFF place la clarté et la
              réciprocité au centre.
            </p>
            <a
              href="#compatibilite"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#111111] text-white text-xs font-bold hover:bg-[#1B4BFF] transition-colors"
            >
              <span>Voir le moteur en action</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Parallax Photo + Interactive 4-Step Tabs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 overflow-hidden rounded-[32px] bg-[#F5F6F8]">
            <ParallaxLayer speed={-0.1}>
              <img
                src="/images/approach-courtyard.jpg"
                alt="Couple marchant dans une cour contemporaine à Paris"
                className="w-full aspect-[4/3] object-cover scale-105"
              />
            </ParallaxLayer>
          </div>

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
                      <p
                        className={`text-xs leading-relaxed ${
                          active ? "text-white/75" : "text-[#666B75]"
                        }`}
                      >
                        {st.desc}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
            <div className="rounded-2xl bg-[#EEF2FF] p-4 text-xs text-[#111111] font-medium">
              <strong className="text-[#1B4BFF]">{activeApproach.previewTitle} :</strong>{" "}
              {activeApproach.previewBody}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Live Compatibility Simulator + Floating Parallax Portraits */}
      <section id="compatibilite" className="bg-[#F5F6F8] py-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Compatibilité réciproque A ↔ B
            </div>
            <h2 className="font-editorial text-4xl font-medium leading-[1.08]">
              Tu sais immédiatement où vous convergez — et ce qui reste à clarifier.
            </h2>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <ParallaxLayer speed={-0.12}>
                <div className="rounded-[24px] overflow-hidden bg-white border border-[#E3E6EC] shadow-md">
                  <img
                    src="/images/profiles/camille.jpg"
                    alt="Camille — profil démo fictif"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-3 text-xs font-bold">Camille, 31 · Démo</div>
                </div>
              </ParallaxLayer>
              <ParallaxLayer speed={0.12} className="mt-8">
                <div className="rounded-[24px] overflow-hidden bg-white border border-[#E3E6EC] shadow-md">
                  <img
                    src={activeScenario.photo}
                    alt={`${activeScenario.name} — profil démo fictif`}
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
                  <div className="text-[11px] text-white/60">{activeScenario.city} · Données fictives</div>
                </div>
                <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/10">
                  Complétude {activeScenario.completeness}%
                </span>
              </div>

              <div className="space-y-2.5 border-b border-white/10 pb-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <div className="text-xs text-white/65">Votre compatibilité</div>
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

      {/* 4. Dark Editorial Quote Carousel (Hinge signature band) */}
      <section id="histoires" className="bg-[#111111] text-white py-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-8">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-white/55">
              Ce que permet la transparence
            </div>

            <div className="text-6xl font-editorial text-[#60A5FA] leading-none select-none">“</div>

            <blockquote className="font-editorial text-2xl sm:text-3xl md:text-4xl font-normal leading-[1.28] text-white">
              {activeStory.quote.replace(/^[«"]|[»"]$/g, "")}
            </blockquote>

            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                {activeStory.tag}
              </div>
              <div className="text-sm text-white/75">{activeStory.author}</div>
            </div>

            {/* 3-segment progress tablist à la Hinge */}
            <div className="grid grid-cols-3 gap-3 pt-4 max-w-md" role="tablist">
              {TESTIMONIAL_STORIES.map((st, idx) => (
                <button
                  key={st.author}
                  type="button"
                  role="tab"
                  aria-selected={storyIdx === idx}
                  aria-label={st.tag}
                  onClick={() => setStoryIdx(idx)}
                  className="py-3 cursor-pointer group text-left"
                >
                  <div
                    className={`h-1 rounded-full transition-colors ${
                      storyIdx === idx
                        ? "bg-[#1B4BFF]"
                        : "bg-white/25 group-hover:bg-white/50"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <ParallaxLayer speed={0.1}>
              <div className="rounded-[32px] overflow-hidden border border-white/10 shadow-2xl">
                <img
                  src={activeStory.image}
                  alt={activeStory.author}
                  className="w-full aspect-[3/4] object-cover"
                />
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 5. Privacy & Non-Negotiables */}
      <section className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <Lock className="w-6 h-6 text-[#1B4BFF]" />
          <h3 className="font-display font-bold text-base">Module intime chiffré</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Chiffrement AES-256-GCM, privé par défaut, jamais utilisé comme consentement ni exposé
            dans les API publiques.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <EyeOff className="w-6 h-6 text-[#111111]" />
          <h3 className="font-display font-bold text-base">Aucun classement physique</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Pas de score de beauté, aucune mensuration obligatoire et contrôle granulaire de chaque
            champ.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <ShieldCheck className="w-6 h-6 text-[#0E9F6E]" />
          <h3 className="font-display font-bold text-base">Contrôle de majorité 18+</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Blocage irréversible, modération des commentaires initiaux, export et suppression RGPD en
            1 clic.
          </p>
        </div>
      </section>

      {/* 6. Pricing */}
      <section id="offres" className="bg-[#F5F6F8] py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Offres transparentes
            </div>
            <h2 className="font-editorial text-3xl md:text-4xl font-medium">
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
                    : "bg-white border-[#E3E6EC] text-[#111111]"
                }`}
              >
                <div className="space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-75">
                    {tier.name}
                  </div>
                  <div className="font-display text-3xl font-extrabold tabular-nums">
                    {tier.price}
                  </div>
                  <p className="text-xs opacity-80">{tier.desc}</p>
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
                  className={`block text-center py-3 rounded-full text-xs font-bold transition-colors ${
                    tier.highlight
                      ? "bg-white text-[#111111] hover:bg-white/90"
                      : "bg-[#111111] text-white hover:bg-[#1B4BFF]"
                  }`}
                >
                  Démarrer avec {tier.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ + Download & Waitlist */}
      <section id="faq" className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="space-y-4">
          <h2 className="font-editorial text-3xl font-medium">Questions fréquentes</h2>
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
          <h3 className="font-editorial text-3xl font-medium">
            Télécharge NO BLUFF sur iOS / Android ou ouvre la Web App
          </h3>
          <p className="text-xs text-white/70 leading-relaxed">
            Nous déployons ville par ville pour garantir la densité locale. Inscris ton e-mail pour
            les versions natives ou lance immédiatement l&apos;app web mobile.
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
                Ouvrir l&apos;app →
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
            <a href="#approche" className="hover:text-white">
              Notre approche
            </a>
            <a href="#offres" className="hover:text-white">
              Tarifs
            </a>
            <Link href="/auth" className="hover:text-white">
              Connexion
            </Link>
            <button
              type="button"
              onClick={() => setShowDownloadModal(true)}
              className="hover:text-white cursor-pointer"
            >
              Télécharger
            </button>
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
