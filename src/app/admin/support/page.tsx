"use client";

import React, { useState, useMemo } from "react";
import { MessageSquare, Send, CheckCircle2, Clock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useBestCash } from "@/lib/store";

export default function AdminSupportPage() {
  const { accounts, supportMessages, replySupportMessage } = useBestCash();
  const [filter, setFilter] = useState<"all" | "open" | "replied">("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  const accountMap = useMemo(() => {
    const m = new Map<string, (typeof accounts)[number]>();
    accounts.forEach((a) => m.set(a.id, a));
    return m;
  }, [accounts]);

  const filtered = useMemo(() => {
    if (filter === "all") return supportMessages;
    return supportMessages.filter((m) => m.status === filter);
  }, [supportMessages, filter]);

  const openCount = supportMessages.filter((m) => m.status === "open").length;

  const handleReply = async (id: string) => {
    const text = (replyDrafts[id] || "").trim();
    if (!text) return;
    setSendingId(id);
    const ok = await replySupportMessage(id, text);
    setSendingId(null);
    if (ok) {
      setReplyDrafts((prev) => ({ ...prev, [id]: "" }));
    }
  };

  return (
    <AppShell mode="admin">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
              Messages clients
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Consultez les demandes envoyées depuis l&apos;espace client et répondez directement.
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 text-xs font-bold self-start">
            {[
              { id: "all", label: `Tous (${supportMessages.length})` },
              { id: "open", label: `En attente (${openCount})` },
              { id: "replied", label: `Répondus (${supportMessages.length - openCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  filter === tab.id
                    ? "bg-[#111827] text-white"
                    : "text-[#6B7280] hover:text-[#111827]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card-fintech rounded-2xl py-14 px-6 text-center space-y-2">
            <MessageSquare className="w-10 h-10 text-[#F58220] mx-auto" />
            <p className="text-sm font-bold text-[#111827]">Aucun message dans cette vue.</p>
            <p className="text-xs text-[#6B7280]">
              Les messages envoyés par les clients depuis « Nous joindre » apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((msg) => {
              const owner = accountMap.get(msg.accountId);
              return (
                <article key={msg.id} className="card-fintech rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E5E7EB]/70">
                    <div>
                      <p className="text-sm font-extrabold text-[#111827]">{msg.subject}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        De <strong className="text-[#111827]">{owner?.fullName ?? msg.accountId}</strong>{" "}
                        {owner ? `(${owner.accountNumber} · ${owner.email})` : ""} ·{" "}
                        {msg.createdAt.slice(0, 10)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        msg.status === "replied"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {msg.status === "replied" ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Répondu
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          En attente
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-sm text-[#111827] leading-relaxed bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-4">
                    {msg.message}
                  </p>

                  {msg.reply ? (
                    <div className="rounded-xl bg-[#111827] text-[#FFFFFF] p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
                        Réponse envoyée {msg.repliedAt ? `le ${msg.repliedAt}` : ""}
                      </p>
                      <p className="text-sm leading-relaxed">{msg.reply}</p>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <textarea
                        rows={2}
                        value={replyDrafts[msg.id] || ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        placeholder="Rédigez votre réponse au client..."
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#111827]"
                      />
                      <button
                        type="button"
                        disabled={sendingId === msg.id}
                        onClick={() => handleReply(msg.id)}
                        className="self-end bg-orange-cta text-white font-extrabold text-xs px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {sendingId === msg.id ? "Envoi..." : "Répondre"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
