"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { NoBluffLogo } from "@/components/NoBluffLogo";
import { ParallaxLayer } from "@/components/ParallaxLayer";
import { QrCodeTag } from "@/components/QrCodeTag";
import { readUtmContext, trackConversionEvent } from "@/lib/analytics/client";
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
    quote: "« Plus besoin de trois rendez-vous pour savoir si vous voulez la même vie. »",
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
    quote: "« Ce qui n'est pas renseigné reste à clarifier — jamais sanctionné d'office. »",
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
    quote: "« Vos attentes divergent sur l'exclusivité : zéro malentendu, zéro temps perdu. »",
  },
];

const CAMPAIGN_SLIDES = [
  {
    tag: "Le physique",
    headline: "Le physique compte ? Arrête de dire le contraire.",
    body: "Une taille, une silhouette, une allure qui te plaît : exprime tes préférences sans gêne. Tu préfères garder tes propres mensurations privées ? C'est toi qui décides.",
    image: "/images/profiles/camille.jpg",
    caption: "Le prince charmant n'existe peut-être pas. Tes critères, si.",
  },
  {
    tag: "L'argent",
    headline: "Tu veux savoir s'il est stable financièrement ? Et alors ?",
    body: "Profession, ambition, revenus, rapport à l'argent : ici, les attentes matérielles se disent sans tabou, sans jamais réduire la valeur d'une personne à son salaire.",
    image: "/images/profiles/soren.jpg",
    caption: "Dire ce qu'on attend évite de perdre des mois à deviner.",
  },
  {
    tag: "Les faux-semblants",
    headline: "Trois rendez-vous pour découvrir que ça ne colle pas ?",
    body: "Relation sérieuse, envie d'enfants ou non, exclusivité, rythme de vie : pose tes cartes dès le départ. Le but n'est pas d'accumuler des matchs, mais de trouver les bonnes correspondances.",
    image: "/images/profiles/ines.jpg",
    caption: "On ne cherche pas à plaire à tout le monde. On cherche à correspondre.",
  },
];

const FAQS = [
  {
    q: "Dois-je afficher toutes mes mensurations ?",
    a: "Non. Chaque champ est facultatif et tu décides précisément ce que tu veux partager ou masquer.",
  },
  {
    q: "Dois-je afficher mes revenus ?",
    a: "Non. Les informations financières sont optionnelles et privées par défaut. Une donnée déclarée est toujours distinguée d'une donnée vérifiée.",
  },
  {
    q: "L'application est-elle réservée aux relations sérieuses ?",
    a: "Non. Relation sérieuse, mariage, durable sans mariage ou non-exclusivité : l'essentiel est d'annoncer la couleur clairement.",
  },
  {
    q: "Puis-je définir des critères physiques précis ?",
    a: "Oui, et indiquer leur importance (jusqu'au critère non négociable), tout en respectant le contrôle de chacun sur ses données.",
  },
  {
    q: "Un score élevé garantit-il une histoire d'amour ?",
    a: "Non. Le score mesure la convergence objective de vos attentes. La rencontre reste humaine, jamais promise à l'avance.",
  },
  {
    q: "Mes préférences intimes sont-elles publiques ?",
    a: "Jamais. Le module intime est isolé, chiffré et strictement privé par défaut.",
  },
];

export default function LandingPage() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showDownloadModal, setShowDownloadModal] = useState(false);

  const [waitEmail, setWaitEmail] = useState("");
  const [waitCity, setWaitCity] = useState("Paris");
  const [waitWebsite, setWaitWebsite] = useState("");
  const [waitStatus, setWaitStatus] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeScenario = INTERACTIVE_SCENARIOS[scenarioIdx];
  const activeSlide = CAMPAIGN_SLIDES[slideIdx];

  useEffect(() => {
    if (!showDownloadModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowDownloadModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showDownloadModal]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "NO BLUFF",
        url: "https://no-bluff.vercel.app",
        logo: "https://no-bluff.vercel.app/opengraph-image",
        sameAs: [],
      },
      {
        "@type": "SoftwareApplication",
        name: "NO BLUFF",
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "Web, iOS, Android",
        url: "https://no-bluff.vercel.app",
        description:
          "Application de rencontre à transparence radicale et compatibilité réciproque sur 8 dimensions.",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "EUR",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  async function submitWaitlist(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setWaitStatus(null);
    const utm = readUtmContext();
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: waitEmail,
          city: waitCity,
          utmSource: utm.utmSource,
          utmCampaign: utm.utmCampaign,
          website: waitWebsite,
        }),
      });
      const data = await res.json();
      setWaitStatus(data.message || data.error || "Enregistré.");
      if (res.ok) {
        setWaitEmail("");
        trackConversionEvent("waitlist_submit", "/");
      }
    } catch {
      setWaitStatus("Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E3E6EC]">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <NoBluffLogo size="md" showTagline />

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#2E3138]">
            <a href="#criteres" className="hover:text-[#1B4BFF] transition-colors">
              Tes critères
            </a>
            <a href="#campagnes" className="hover:text-[#1B4BFF] transition-colors">
              Sans détour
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
              onClick={() => {
                setShowDownloadModal(true);
                trackConversionEvent("qr_modal_open", "/");
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#1B4BFF]" />
              <span>Tag mobile</span>
            </button>
            <Link
              href="/rejoindre"
              onClick={() => trackConversionEvent("landing_cta_click", "/")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1B4BFF] text-white text-xs sm:text-sm font-semibold hover:bg-[#103BE0] transition-colors"
            >
              <span>Rejoindre</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
      {/* 1. Hero — Editorial Punch + Parallaxe + Tag Mobile Scannable */}
      <section className="relative min-h-[84vh] flex items-center overflow-hidden bg-[#111111]">
        <ParallaxLayer speed={-0.18} className="absolute inset-0 -top-12 -bottom-12">
          <Image
            src="/images/hero-terrace.jpg"
            alt="Rencontre directe autour d'un café à Paris"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-80"
          />
        </ParallaxLayer>
        <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-black/30" />

        <div className="relative z-10 max-w-6xl mx-auto w-full px-4 py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-8 space-y-5 text-white">
            <div className="flex items-center gap-3">
              <span className="w-8 h-[2px] bg-[#1B4BFF] rounded-full" aria-hidden="true" />
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur text-xs font-semibold text-white">
                <span className="w-2 h-2 rounded-full bg-[#1B4BFF]" />
                <span>Carte sur table · Pas de cinéma</span>
              </div>
            </div>

            <h1 className="font-editorial text-4xl sm:text-6xl md:text-7xl font-medium leading-[1.03] tracking-tight">
              On arrête de{" "}
              <span className="italic text-[#93C5FD]">faire semblant.</span>
            </h1>

            <p className="text-lg sm:text-xl font-semibold text-white max-w-xl">
              Tu as des critères. Autant les assumer.
            </p>

            <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
              Tu regardes le physique. Tu regardes la stabilité. Tu sais ce que tu veux — ou ce que
              tu ne veux plus. Dis-le dès le départ, et découvre les profils qui correspondent à tes
              attentes dans les deux sens.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/rejoindre"
                onClick={() => trackConversionEvent("landing_cta_click", "/")}
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#1B4BFF] text-white font-semibold text-sm hover:bg-[#103BE0] transition-all shadow-lg shadow-[#1B4BFF]/30"
              >
                <span>Rejoindre No Bluff</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setShowDownloadModal(true);
                  trackConversionEvent("qr_modal_open", "/");
                }}
                className="inline-flex items-center gap-2.5 px-6 py-4 rounded-full bg-white text-[#111111] font-semibold text-sm hover:bg-white/90 transition-colors cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-[#1B4BFF]" />
                <span>Ouvrir sur téléphone</span>
              </button>
            </div>

            <div className="text-xs font-medium text-white/70">
              Inscription gratuite · Réservé aux adultes (18+) · Zéro notation des corps
            </div>
          </div>

          {/* Scannable Photo Tag right in Hero on desktop — axe médian entre titre et sous-titre, descend au scroll */}
          <div className="lg:col-span-4 hidden lg:flex justify-end items-center lg:-mt-16">
            <ParallaxLayer speed={-0.16}>
              <QrCodeTag
                size={136}
                label="Photographiez ce tag"
                sublabel="Accès direct mobile"
              />
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 2. Tu as des critères. Autant les dire. (Asymétrie Hinge + Parallaxe) */}
      <section id="criteres" className="max-w-6xl mx-auto px-4 py-24 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Juste de la clarté
            </div>
            <h2 className="font-editorial text-4xl md:text-5xl font-medium leading-[1.06] text-[#111111]">
              Tu as des critères. On le sait.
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
              Sa taille, son allure, son rythme de vie, son ambition ou son projet de famille :
              pourquoi attendre des semaines pour découvrir ce qui compte vraiment ?
            </p>
            <p className="text-xs text-[#666B75] leading-relaxed">
              Chez No Bluff, les critères ne sont pas un secret honteux. Aucun jugement, aucun
              discours hypocrite — juste deux personnes lucides.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 overflow-hidden rounded-[32px] bg-[#F5F6F8]">
            <ParallaxLayer speed={-0.1}>
              <Image
                src="/images/approach-courtyard.jpg"
                alt="Discussion sans détour à Paris"
                width={960}
                height={720}
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="w-full aspect-[4/3] object-cover scale-105"
              />
            </ParallaxLayer>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 gap-4">
            <div className="rounded-[24px] bg-[#F5F6F8] p-6 space-y-2">
              <div className="text-xs font-bold text-[#1B4BFF]">
                01 · Le physique compte ? Assume-le.
              </div>
              <p className="text-sm text-[#111111] font-medium leading-relaxed">
                Exprime tes préférences de taille, de silhouette ou de style. Et si tu préfères
                garder certaines mensurations pour toi, tu gardes le contrôle.
              </p>
            </div>

            <div className="rounded-[24px] bg-[#F5F6F8] p-6 space-y-2">
              <div className="text-xs font-bold text-[#1B4BFF]">
                02 · L&apos;argent compte ? Parlons-en.
              </div>
              <p className="text-sm text-[#111111] font-medium leading-relaxed">
                Situation professionnelle, ambition, stabilité financière : tu peux préciser ce que
                tu recherches, sans confondre attentes matérielles et valeur humaine.
              </p>
            </div>

            <div className="rounded-[24px] bg-[#111111] text-white p-6 space-y-2">
              <div className="text-xs font-bold text-[#60A5FA]">
                03 · Fini les surprises au troisième rendez-vous.
              </div>
              <p className="text-sm text-white/90 leading-relaxed">
                Sérieux, exclusif, envie d&apos;enfants ou liberté assumée : dis-le dès le profil. Le
                but n&apos;est pas de multiplier les matchs, mais les vraies correspondances.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Campagnes Éditoriales — Carrousel sombre avec Parallaxe */}
      <section id="campagnes" className="bg-[#111111] text-white py-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-7">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
              {activeSlide.tag}
            </div>

            <h2 className="font-editorial text-3xl sm:text-5xl font-medium leading-[1.08] text-white">
              {activeSlide.headline}
            </h2>

            <p className="text-base text-white/80 leading-relaxed max-w-xl">
              {activeSlide.body}
            </p>

            <div className="text-xs font-semibold text-[#34D399]">{activeSlide.caption}</div>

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
                  <div className="text-[11px] font-semibold text-white/65 mt-2 truncate">
                    {sl.tag}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <ParallaxLayer speed={0.1}>
              <div className="rounded-[32px] overflow-hidden border border-white/10 shadow-2xl">
                <Image
                  src={activeSlide.image}
                  alt={activeSlide.tag}
                  width={720}
                  height={960}
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="w-full aspect-[3/4] object-cover"
                />
              </div>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* 4. Ton profil, tes règles + Simulateur de compatibilité A <-> B */}
      <section id="compatibilite" className="bg-[#F5F6F8] py-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
              Le matching qui regarde les deux côtés
            </div>
            <h2 className="font-editorial text-4xl font-medium leading-[1.08]">
              Ton profil, tes règles.
            </h2>
            <p className="text-sm text-[#2E3138] leading-relaxed">
              La transparence ne veut pas dire tout dévoiler à tout le monde. Tu choisis ce qui est
              public, ce qui reste privé et ce qui est non négociable.
            </p>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <ParallaxLayer speed={-0.12}>
                <div className="rounded-[24px] overflow-hidden bg-white border border-[#E3E6EC] shadow-md">
                  <Image
                    src="/images/profiles/camille.jpg"
                    alt="Camille — profil démo"
                    width={480}
                    height={640}
                    sizes="(max-width: 1024px) 45vw, 240px"
                    className="w-full aspect-[3/4] object-cover"
                  />
                  <div className="p-3 text-xs font-bold">Camille, 31 · Démo</div>
                </div>
              </ParallaxLayer>
              <ParallaxLayer speed={0.12} className="mt-8">
                <div className="rounded-[24px] overflow-hidden bg-white border border-[#E3E6EC] shadow-md">
                  <Image
                    src={activeScenario.photo}
                    alt={activeScenario.name}
                    width={480}
                    height={640}
                    sizes="(max-width: 1024px) 45vw, 240px"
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
                  onClick={() => {
                    setScenarioIdx(i);
                    trackConversionEvent("scenario_switch", "/");
                  }}
                  className={`flex-1 py-2.5 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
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
                    {activeScenario.city} · Exemple illustratif
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white/10">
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
                    className={`text-xs font-semibold ${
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
                    <span className={`font-semibold tabular-nums ${d.tone}`}>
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
            Les préférences intimes sont chiffrées en AES-256-GCM, privées par défaut et jamais
            assimilées à un consentement.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <EyeOff className="w-6 h-6 text-[#111111]" />
          <h3 className="font-display font-bold text-base">Zéro humiliation, zéro notation</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            La provocation vise les faux-semblants, jamais la valeur des personnes. Aucun classement
            public des physiques.
          </p>
        </div>
        <div className="rounded-[28px] border border-[#E3E6EC] p-7 space-y-3">
          <ShieldCheck className="w-6 h-6 text-[#0E9F6E]" />
          <h3 className="font-display font-bold text-base">Déclaré ≠ Vérifié</h3>
          <p className="text-xs text-[#666B75] leading-relaxed">
            Une donnée déclarée n&apos;est jamais affichée comme vérifiée. Export et suppression
            RGPD accessibles en un clic.
          </p>
        </div>
      </section>

      {/* 6. Offres */}
      <section id="offres" className="bg-[#111111] text-white py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-12">
          <div className="max-w-2xl space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
              Tu veux du concret ? Bienvenue.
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
                  className="block text-center py-3 rounded-full text-xs font-semibold bg-white text-[#111111] hover:bg-white/90 transition-colors"
                >
                  Créer mon profil
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. FAQ & Tag Photo Scannable + Liste d'attente */}
      <section id="faq" className="max-w-6xl mx-auto px-4 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-6 space-y-4">
          <h2 className="font-editorial text-3xl font-medium">Questions directes</h2>
          <div className="space-y-2.5">
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="rounded-2xl bg-[#F5F6F8] overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={`faq-panel-${idx}`}
                    onClick={() => {
                      const next = open ? null : idx;
                      setOpenFaq(next);
                      if (next !== null) trackConversionEvent("faq_open", "/");
                    }}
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
                    <p
                      id={`faq-panel-${idx}`}
                      className="px-5 pb-5 text-xs text-[#666B75] leading-relaxed"
                    >
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-[32px] bg-[#111111] text-white p-7 md:p-9 space-y-6 self-start">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#60A5FA]">
                Tes critères. Tes choix. Ta liberté.
              </div>
              <h3 className="font-editorial text-3xl font-medium leading-tight">
                Passe sur mobile en un coup d&apos;œil.
              </h3>
              <p className="text-xs text-white/70 leading-relaxed">
                Flashe ce tag avec l&apos;appareil photo de ton téléphone pour ouvrir directement
                No Bluff, ou inscris ton e-mail pour les sorties App Store et Google Play.
              </p>
            </div>
            <div className="shrink-0 self-center">
              <QrCodeTag
                dark
                size={132}
                label="Tag mobile"
                sublabel="Scannez-moi"
              />
            </div>
          </div>

          <form onSubmit={submitWaitlist} className="space-y-3 pt-2 border-t border-white/10">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={waitWebsite}
              onChange={(e) => setWaitWebsite(e.target.value)}
              className="hidden"
            />
            <input
              type="email"
              required
              aria-label="Adresse e-mail"
              placeholder="ton.email@exemple.fr"
              value={waitEmail}
              onChange={(e) => setWaitEmail(e.target.value)}
              className="w-full rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:border-[#1B4BFF]"
            />
            <input
              type="text"
              aria-label="Ville"
              placeholder="Ville (ex. Paris, Lyon)"
              value={waitCity}
              onChange={(e) => setWaitCity(e.target.value)}
              className="w-full rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder:text-white/50 outline-none focus:border-[#1B4BFF]"
            />
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 rounded-full bg-[#1B4BFF] text-white py-3.5 px-5 text-sm font-semibold hover:bg-[#103BE0] transition-colors cursor-pointer"
              >
                {submitting ? "Enregistrement..." : "M'avertir sur iOS / Android"}
              </button>
              <Link
                href="/rejoindre"
                className="rounded-full bg-white text-[#111111] py-3.5 px-5 text-sm font-semibold hover:bg-white/90 transition-colors"
              >
                Rejoindre l&apos;app →
              </Link>
            </div>
          </form>
          {waitStatus && <p className="text-xs font-bold text-[#34D399]">{waitStatus}</p>}
        </div>
      </section>

      </main>

      {/* Footer */}
      <footer className="bg-[#111111] text-white border-t border-white/10 py-12">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-between gap-6 text-xs text-white/65">
          <NoBluffLogo size="sm" darkSurface showTagline />
          <div className="flex flex-wrap items-center gap-5 font-medium">
            <a href="#criteres" className="hover:text-white">
              Tes critères
            </a>
            <a href="#campagnes" className="hover:text-white">
              Sans détour
            </a>
            <a href="#offres" className="hover:text-white">
              Offres
            </a>
            <Link href="/rejoindre" className="hover:text-white">
              Rejoindre
            </Link>
            <Link href="/confidentialite" className="hover:text-white">
              Confidentialité
            </Link>
            <Link href="/cgu" className="hover:text-white">
              CGU
            </Link>
            <Link href="/mentions-legales" className="hover:text-white">
              Mentions légales
            </Link>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("nobluff-open-cmp"))}
              className="hover:text-white underline cursor-pointer"
            >
              Gérer mes cookies
            </button>
          </div>
        </div>
      </footer>

      {/* Modal Tag Photo & Téléchargement */}
      {showDownloadModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-[32px] bg-white p-7 space-y-5 border border-[#E3E6EC]">
            <div className="flex items-center justify-between">
              <NoBluffLogo size="sm" />
              <button
                type="button"
                aria-label="Fermer la fenêtre du tag mobile"
                onClick={() => setShowDownloadModal(false)}
                className="p-1.5 rounded-full bg-[#F5F6F8] text-[#666B75] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center space-y-2">
              <h3 id="qr-modal-title" className="font-display text-xl font-extrabold">
                Photographiez pour ouvrir sur mobile
              </h3>
              <p className="text-xs text-[#666B75] leading-relaxed">
                Pointez l&apos;appareil photo de votre téléphone vers ce tag pour lancer No Bluff
                directement.
              </p>
            </div>

            <div className="flex justify-center">
              <QrCodeTag
                size={196}
                label="Tag officiel No Bluff"
                sublabel="https://no-bluff.vercel.app/rejoindre"
              />
            </div>

            <Link
              href="/rejoindre"
              className="block w-full text-center rounded-full bg-[#1B4BFF] text-white py-3.5 text-sm font-semibold hover:bg-[#103BE0]"
            >
              Ouvrir sur cet appareil →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
