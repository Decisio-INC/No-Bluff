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
          <h1 className="font-display text-2xl font-bold">Messages</h1>
          <p className="text-xs text-[#777777]">
            Échanges uniquement entre matchs réciproques. Modération active et blocage immédiat.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[540px]">
          {/* Matches sidebar */}
          <aside className="md:col-span-4 rounded-3xl bg-white border border-[#E9E7E2] p-3 space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#777777] px-2 py-1">
              Matchs actifs ({matches.length})
            </div>
            {matches.length === 0 ? (
              <p className="text-xs text-[#777777] px-2 py-4">
                Aucun match actif pour l&apos;instant.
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
                  className={`w-full text-left rounded-2xl p-3 border transition-colors cursor-pointer ${
                    activeConvId === m.conversationId
                      ? "bg-[#151515] text-white border-[#151515]"
                      : "bg-[#F8F7F4] border-[#E9E7E2] hover:border-[#151515]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{m.partner.displayName}</span>
                    <span className="text-xs font-bold tabular-nums text-[#F16C4B]">
                      {m.mutualScore} %
                    </span>
                  </div>
                  <p
                    className={`text-xs truncate mt-1 ${
                      activeConvId === m.conversationId ? "text-[#D9C6AC]" : "text-[#777777]"
                    }`}
                  >
                    {m.lastMessage?.body || "C'est réciproque. À vous de jouer."}
                  </p>
                </button>
              ))
            )}
          </aside>

          {/* Chat panel */}
          <section className="md:col-span-8 rounded-3xl bg-white border border-[#E9E7E2] flex flex-col justify-between overflow-hidden">
            {!partner ? (
              <div className="p-10 text-center text-sm text-[#777777] my-auto">
                Sélectionne un match pour ouvrir la conversation.
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-[#E9E7E2] flex items-center justify-between gap-3">
                  <div>
                    <div className="font-display font-bold text-base">
                      {partner.displayName}, {partner.age}
                    </div>
                    <div className="text-xs text-[#777777]">
                      {partner.approximateArea} · Compatibilité {partner.compatibility?.mutualScore}%
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={unmatchCurrent}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E9E7E2] text-xs hover:border-[#151515] cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" /> Fin du match
                    </button>
                    <button
                      type="button"
                      onClick={blockPartner}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#E9E7E2] text-xs text-[#C93B2B] hover:bg-[#FCECEB] cursor-pointer"
                    >
                      <Ban className="w-3.5 h-3.5" /> Bloquer
                    </button>
                  </div>
                </div>

                {/* Messages list */}
                <div className="flex-1 p-4 space-y-3 max-h-[380px] overflow-y-auto bg-[#F8F7F4]/50">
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
                              ? "bg-white border border-[#E9E7E2] text-[#151515]"
                              : "bg-[#151515] text-[#F8F7F4]"
                          }`}
                        >
                          <p>{msg.body}</p>
                          <div className="flex items-center justify-end gap-2 mt-1 text-[10px] opacity-70">
                            {msg.reaction && <span>{msg.reaction}</span>}
                            {!isPartner && msg.read_at && <span>Lu</span>}
                            <button
                              type="button"
                              onClick={() => reactMessage(msg.id, "👍")}
                              className="hover:opacity-100 cursor-pointer"
                            >
                              👍
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteLocalMessage(msg.id)}
                              className="hover:text-[#F16C4B] cursor-pointer"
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

                {/* Icebreakers & Composer */}
                <div className="p-4 border-t border-[#E9E7E2] space-y-3 bg-white">
                  {icebreakers.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-[#777777]">
                        <Sparkles className="w-3.5 h-3.5 text-[#F16C4B]" />
                        <span>Suggestions basées sur le profil visible :</span>
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {icebreakers.map((s, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setDraft(s)}
                            className="shrink-0 max-w-xs truncate px-3 py-1.5 rounded-full bg-[#F8F7F4] border border-[#E9E7E2] text-xs hover:border-[#F16C4B] cursor-pointer"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {error && <div className="text-xs text-[#C93B2B] font-medium">{error}</div>}

                  <form onSubmit={sendMessage} className="flex gap-2">
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={`Écrire à ${partner.displayName}...`}
                      className="flex-1 rounded-full border border-[#E9E7E2] bg-[#F8F7F4] px-4 py-2.5 text-sm outline-none focus:border-[#151515]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F16C4B] text-white text-sm font-semibold hover:bg-[#DC5838] cursor-pointer"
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
