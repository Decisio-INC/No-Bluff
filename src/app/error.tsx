"use client";

import Link from "next/link";
import { NoBluffLogo } from "@/components/NoBluffLogo";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-white text-[#111111] flex flex-col items-center justify-center px-4 text-center space-y-6">
      <NoBluffLogo size="md" showTagline />
      <div className="space-y-2 max-w-md">
        <div className="text-xs font-bold uppercase tracking-[0.16em] text-[#DC2626]">
          Incident temporaire
        </div>
        <h1 className="font-editorial text-3xl font-medium">
          Un imprévu technique est survenu.
        </h1>
        <p className="text-sm text-[#666B75]">
          Tu peux réessayer immédiatement ou revenir à l&apos;accueil.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="px-6 py-3 rounded-full bg-[#1B4BFF] text-white text-sm font-semibold cursor-pointer"
        >
          Réessayer
        </button>
        <Link
          href="/"
          className="px-6 py-3 rounded-full bg-[#F5F6F8] text-[#111111] text-sm font-semibold"
        >
          Accueil
        </Link>
      </div>
    </main>
  );
}
