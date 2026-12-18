"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CompatibilityCard } from "@/components/CompatibilityCard";
import { PublicProfileCard } from "@/lib/types";
import { Ban, Heart, MapPin, ShieldCheck, Star, X } from "lucide-react";

interface ReceivedLike {
  likeId: string;
  targetType: string;
  isSuperLike: boolean;
  comment: string | null;
  createdAt: string;
  sender: PublicProfileCard;
}

export default function LikesPage() {
  const [received, setReceived] = useState<ReceivedLike[]>([]);
  const [sent, setSent] = useState<
    Array<{ likeId: string; status: string; isSuperLike: boolean; receiver: PublicProfileCard | null }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);

  async function loadLikes() {
    setLoading(true);
    const res = await fetch("/api/likes");
    if (res.ok) {
      const data = await res.json();
      setReceived(data.received || []);
      setSent(data.sent || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadLikes();
  }, []);

  async function respond(likeId: string, decision: "ACCEPT" | "DECLINE") {
    const res = await fetch("/api/likes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ likeId, decision }),
    });
    const data = await res.json();
    if (res.ok) {
      setBanner(
        data.matched
          ? "C'est réciproque. À vous de jouer — rendez-vous dans Messages !"
          : "Décision enregistrée."
      );
      await loadLikes();
    }
  }

  async function blockUser(userId: string) {
    await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BLOCK", targetUserId: userId }),
    });
    setBanner("Utilisateur bloqué.");
    await loadLikes();
  }

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold">Likes reçus</h1>
            <p className="text-xs text-[#666B75]">
              Ils ont remarqué ton profil. À toi de décider.
            </p>
          </div>
          {received.length > 0 && (
            <span className="px-3 py-1 rounded-full bg-[#1B4BFF] text-white text-xs font-bold tabular-nums">
              {received.length} en attente
            </span>
          )}
        </div>

        {banner && (
          <div className="rounded-2xl bg-[#111111] text-white p-4 flex items-center justify-between gap-3 text-xs font-semibold">
            <span>{banner}</span>
            <Link href="/app/messages" className="text-[#60A5FA] underline shrink-0">
              Ouvrir Messages →
            </Link>
          </div>
        )}

        {loading ? (
          <div className="rounded-[28px] bg-[#F5F6F8] p-10 text-center text-sm text-[#666B75]">
            Chargement...
          </div>
        ) : received.length === 0 ? (
          <div className="rounded-[28px] bg-[#F5F6F8] p-10 text-center text-sm text-[#666B75]">
            Aucun intérêt en attente pour le moment.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {received.map((item) => {
              const photoUrl = item.sender.media?.[0]?.url;
              return (
                <div
                  key={item.likeId}
                  className="rounded-[30px] bg-white border border-[#E3E6EC] overflow-hidden shadow-xs flex flex-col"
                >
                  {/* Photo mise en avant dès le haut de la carte */}
                  <div className="relative aspect-[4/3] bg-[#111111]">
                    {photoUrl && (
                      <img
                        src={photoUrl}
                        alt={item.sender.displayName}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between gap-2">
                        {item.sender.verifications.selfie === "VERIFIED" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#111111] text-[11px] font-bold">
                            <ShieldCheck className="w-3.5 h-3.5 text-[#0E9F6E]" />
                            Selfie vérifié
                          </span>
                        ) : (
                          <span />
                        )}
                        {item.isSuperLike && (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#1B4BFF] text-white text-[11px] font-bold shadow">
                            <Star className="w-3 h-3 fill-current" /> Coup de cœur
                          </span>
                        )}
                      </div>

                      <div className="flex items-end justify-between gap-2 text-white">
                        <div>
                          <h2 className="font-editorial text-2xl font-medium leading-tight">
                            {item.sender.displayName}, {item.sender.age}
                          </h2>
                          <div className="flex items-center gap-1 text-xs text-white/80 mt-0.5">
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{item.sender.approximateArea}</span>
                          </div>
                        </div>
                        {item.sender.compatibility && (
                          <span className="px-3 py-1 rounded-full bg-[#0E9F6E] text-white text-xs font-extrabold tabular-nums">
                            {item.sender.compatibility.mutualScore}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Dock purement iconographique + Message + Compatibilité */}
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => blockUser(item.sender.userId)}
                        className="p-3 rounded-full bg-[#F5F6F8] text-[#666B75] hover:text-[#DC2626] cursor-pointer"
                        aria-label={`Bloquer ${item.sender.displayName}`}
                        title="Bloquer"
                      >
                        <Ban className="w-4 h-4" />
                      </button>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => respond(item.likeId, "DECLINE")}
                          aria-label={`Passer ${item.sender.displayName}`}
                          className="w-12 h-12 rounded-full bg-white border border-[#E3E6EC] shadow-md flex items-center justify-center text-[#111111] hover:text-[#EF4444] hover:border-[#EF4444]/40 cursor-pointer transition-transform hover:scale-105"
                        >
                          <X className="w-5 h-5 stroke-[2.5]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => respond(item.likeId, "ACCEPT")}
                          aria-label={`Accepter ${item.sender.displayName}`}
                          className="w-12 h-12 rounded-full bg-[#1B4BFF] text-white shadow-lg shadow-[#1B4BFF]/30 flex items-center justify-center hover:bg-[#103BE0] cursor-pointer transition-transform hover:scale-105"
                        >
                          <Heart className="w-5 h-5 fill-current" />
                        </button>
                      </div>
                    </div>

                    {item.comment && (
                      <div className="rounded-2xl bg-[#EEF2FF] p-3.5 text-xs sm:text-sm text-[#111111] leading-relaxed">
                        « {item.comment} »
                      </div>
                    )}

                    {item.sender.compatibility && (
                      <CompatibilityCard compatibility={item.sender.compatibility} compact />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {sent.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="font-display text-base font-extrabold">Intérêts envoyés</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sent.map((s) => (
                <div
                  key={s.likeId}
                  className="rounded-2xl bg-[#F5F6F8] p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {s.receiver?.media?.[0] && (
                      <img
                        src={s.receiver.media[0].url}
                        alt={s.receiver.displayName}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">
                        {s.receiver?.displayName || "Profil"}
                      </div>
                      <div className="text-xs text-[#666B75]">
                        {s.status === "ACCEPTED" ? "Match accepté" : "En attente"}
                      </div>
                    </div>
                  </div>
                  {s.isSuperLike && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B4BFF] shrink-0">
                      <Star className="w-3.5 h-3.5 fill-current" />
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
