import Link from "next/link";
import { NoBluffLogo } from "@/components/NoBluffLogo";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-white text-[#111111] flex flex-col items-center justify-center px-4 text-center space-y-6">
      <NoBluffLogo size="md" showTagline />
      <div className="space-y-2 max-w-md">
        <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#1B4BFF]">
          Erreur 404
        </div>
        <h1 className="font-editorial text-4xl font-medium">
          Cette page n&apos;existe pas.
        </h1>
        <p className="text-sm text-[#666B75]">
          Pas de détour inutile : retrouve l&apos;accueil ou accède directement à l&apos;application.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="px-6 py-3 rounded-full bg-[#111111] text-white text-sm font-semibold hover:bg-[#2E3138]"
        >
          Retour à l&apos;accueil
        </Link>
        <Link
          href="/rejoindre"
          className="px-6 py-3 rounded-full bg-[#1B4BFF] text-white text-sm font-semibold hover:bg-[#103BE0]"
        >
          Ouvrir l&apos;app
        </Link>
      </div>
    </main>
  );
}
