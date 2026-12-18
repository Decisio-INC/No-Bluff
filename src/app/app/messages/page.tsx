"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PublicProfileCard } from "@/lib/types";
import { Ban, Send, Sparkles, Trash2, Unlink } from "lucide-react";

interface MatchItem {
  matchId: string;
  conversationId: string;
  mutualScore: number;
  lastMessage: { body: string; sender_id: string; created_at: string } | null;
  partner: PublicProfileCard;
}

interface ChatMessage {
  id: string;
  sender_id: string;
  body: string;
  reaction: string | null;
  read_at: string | null;
  created_at: string;
}

export default function MessagesPage() {
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [partner, setPartner] = useState<PublicProfileCard | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [icebreakers, setIcebreakers] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loadMatches = useCallback(async () => {
    const res = await fetch("/api/matches");
    if (res.ok) {
      const data = await res.json();
      const list: MatchItem[] = data.matches || [];
      setMatches(list);
      if (!activeConvId && list.length > 0) {
        setActiveConvId(list[0].conversationId);
        setActiveMatchId(list[0].matchId);
      }
    }
  }, [activeConvId]);

  const loadConversation = useCallback(async (convId: string) => {
    const res = await fetch(`/api/messages?conversationId=${encodeURIComponent(convId)}`);
    if (res.ok) {
      const data = await res.json();
      setPartner(data.partner || null);
      setMessages(data.messages || []);
      setIcebreakers(data.icebreakers?.suggestions || []);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  useEffect(() => {
    if (!activeConvId) return;
    loadConversation(activeConvId);
    const timer = setInterval(() => loadConversation(activeConvId), 4000);
    return () => clearInterval(timer);
  }, [activeConvId, loadConversation]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeConvId || !draft.trim()) return;
    setError(null);
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ conversationId: activeConvId, body: draft }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Envoi refusé.");
      return;
    }
    setDraft("");
    await loadConversation(activeConvId);
    await loadMatches();
  }

  async function reactMessage(messageId: string, reaction: string) {
    await fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, reaction }),
    });
    if (activeConvId) await loadConversation(activeConvId);
  }

  async function deleteLocalMessage(messageId: string) {
    await fetch("/api/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, deleteLocal: true }),
    });
    if (activeConvId) await loadConversation(activeConvId);
  }

  async function unmatchCurrent() {
    if (!activeMatchId) return;
    await fetch(`/api/matches?matchId=${encodeURIComponent(activeMatchId)}`, {
      method: "DELETE",
    });
    setActiveConvId(null);
    setPartner(null);
    setMessages([]);
    await loadMatches();
  }

  async function blockPartner() {
    if (!partner) return;
    await fetch("/api/safety", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BLOCK", targetUserId: partner.userId }),
    });
    setActiveConvId(null);
    setPartner(null);
    setMessages([]);
    await loadMatches();
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold">
            Les bons échanges commencent sans détour.
          </h1>
          <p className="text-xs text-[#666B75]">
            C&apos;est réciproque. Vous avez choisi de vous découvrir — à vous de jouer.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[540px]">
          <aside className="md:col-span-4 rounded-[28px] bg-[#F5F6F8] p-3 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#666B75] px-2 py-1">
              Matchs actifs ({matches.length})
            </div>
            {matches.length === 0 ? (
              <p className="text-xs text-[#666B75] px-2 py-4">
                Pas encore de réciprocité. Les bonnes correspondances prennent parfois un peu de
                temps.
              </p>
            ) : (
              matches.map((m) => (
                <button
                  key={m.conversationId}
                  type="button"
                  onClick={() => {
                    setActiveConvId(m.conversationId);
                    setActiveMatchId(m.matchId);
                  }}
                  className={`w-full text-left rounded-2xl p-3 flex items-center gap-3 transition-colors cursor-pointer ${
                    activeConvId === m.conversationId
                      ? "bg-[#111111] text-white"
                      : "bg-white hover:bg-[#ECEEF2]"
                  }`}
                >
                  {m.partner.media?.[0] && (
                    <img
                      src={m.partner.media[0].url}
                      alt={m.partner.displayName}
                      className="w-11 h-11 rounded-full object-cover shrink-0 bg-[#111111]"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm truncate">{m.partner.displayName}</span>
                      <span className="text-xs font-extrabold tabular-nums text-[#0E9F6E] shrink-0">
                        {m.mutualScore}%
                      </span>
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        activeConvId === m.conversationId ? "text-white/70" : "text-[#666B75]"
                      }`}
                    >
                      {m.lastMessage?.body || "C'est réciproque. À vous de jouer."}
                    </p>
                  </div>
                </button>
              ))
            )}
          </aside>

          <section className="md:col-span-8 rounded-[28px] bg-white border border-[#E3E6EC] flex flex-col justify-between overflow-hidden">
            {!partner ? (
              <div className="p-10 text-center text-sm text-[#666B75] my-auto">
                Sélectionne un match pour ouvrir la conversation.
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-[#E3E6EC] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    {partner.media?.[0] && (
                      <img
                        src={partner.media[0].url}
                        alt={partner.displayName}
                        className="w-10 h-10 rounded-full object-cover shrink-0 bg-[#111111]"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-display font-bold text-base truncate">
                        {partner.displayName}, {partner.age}
                      </div>
                      <div className="text-xs text-[#666B75] truncate">
                        {partner.approximateArea} · {partner.compatibility?.mutualScore}%
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={unmatchCurrent}
                      className="inline-flex items-center gap-1 whitespace-nowrap px-3 py-1.5 rounded-full bg-[#F5F6F8] text-xs font-semibold hover:bg-[#ECEEF2] cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" /> Fin du match
                    </button>
                    <button
                      type="button"
                      onClick={blockPartner}
                      className="inline-flex items-center gap-1 whitespace-nowrap px-3 py-1.5 rounded-full bg-[#FEF2F2] text-xs font-semibold text-[#DC2626] cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" /> Bloquer
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-4 space-y-3 max-h-[380px] overflow-y-auto bg-[#F5F6F8]/60">
                  {messages.map((msg) => {
                    const isPartner = msg.sender_id === partner.userId;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isPartner ? "items-start" : "items-end"}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                            isPartner
                              ? "bg-white border border-[#E3E6EC] text-[#111111]"
                              : "bg-[#1B4BFF] text-white"
                          }`}
                        >
                          <p>{msg.body}</p>
                          <div className="flex items-center justify-end gap-2 mt-1 text-[10px] opacity-75">
                            {msg.reaction && <span>{msg.reaction}</span>}
                            {!isPartner && msg.read_at && <span>Lu</span>}
                            <button
                              type="button"
                              onClick={() => reactMessage(msg.id, "👍")}
                              className="cursor-pointer"
                            >
                              👍
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLocalMessage(msg.id)}
                              className="cursor-pointer"
                              title="Supprimer pour moi"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 border-t border-[#E3E6EC] space-y-3 bg-white">
                  {icebreakers.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-[#666B75]">
                        <Sparkles className="w-3.5 h-3.5 text-[#1B4BFF]" />
                        <span>Suggestions basées sur le profil visible :</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {icebreakers.map((s, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setDraft(s)}
                            className="text-left px-3.5 py-2 rounded-2xl bg-[#EEF2FF] text-[#1B4BFF] text-xs font-medium leading-snug cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {error && <div className="text-xs text-[#DC2626] font-semibold">{error}</div>}

                  <form onSubmit={sendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Écrire à ${partner.displayName}...`}
                      className="flex-1 rounded-full border border-[#E3E6EC] bg-[#F5F6F8] px-4 py-3 text-sm outline-none focus:border-[#1B4BFF] focus:bg-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#1B4BFF] text-white text-sm font-semibold hover:bg-[#103BE0] cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Envoyer</span>
                    </button>
                  </form>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
