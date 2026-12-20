"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Phone, Mail, ShieldAlert, Send, Clock, ArrowLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BestCashLogo } from "@/components/Logo";
import { useBestCash } from "@/lib/store";

export default function SupportPage() {
  const { session, isLoading, activeAccount, supportMessages, sendSupportMessage } = useBestCash();
  const [subject, setSubject] = useState("Question sur un virement");
  const [message, setMessage] = useState("");

  const myMessages = supportMessages.filter((m) => m.accountId === activeAccount.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const ok = await sendSupportMessage(subject, message.trim());
    if (ok) setMessage("");
  };

  const contactCards = (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="card-fintech rounded-2xl p-5 space-y-2">
        <Phone className="w-5 h-5 text-[#F58220]" />
        <h2 className="text-sm font-extrabold text-[#111827]">Conseiller dédié</h2>
        <p className="font-mono text-sm font-bold text-[#111827]">+33 1 86 47 22 00</p>
        <p className="text-xs text-[#6B7280] flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" /> Lun–Sam · 8h–20h
        </p>
      </div>

      <div className="card-fintech rounded-2xl p-5 space-y-2">
        <ShieldAlert className="w-5 h-5 text-red-600" />
        <h2 className="text-sm font-extrabold text-[#111827]">Opposition carte 24/7</h2>
        <p className="font-mono text-sm font-bold text-red-600">+33 1 86 47 99 99</p>
        <p className="text-xs text-[#6B7280]">Perte, vol ou fraude immédiate</p>
      </div>

      <div className="card-fintech rounded-2xl p-5 space-y-2">
        <Mail className="w-5 h-5 text-[#F58220]" />
        <h2 className="text-sm font-extrabold text-[#111827]">Messagerie directe</h2>
        <p className="text-sm font-bold text-[#111827]">support@bestcash.com</p>
        <p className="text-xs text-[#6B7280]">Réponse sous 2 heures ouvrées</p>
      </div>
    </div>
  );

  if (!isLoading && !session) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col">
        <header className="bg-[#FFFBF5] border-b border-[#F3E8D2] px-6 py-4 flex items-center justify-between">
          <BestCashLogo variant="dark" size="sm" />
          <Link
            href="/login"
            className="bg-orange-cta text-white text-xs font-extrabold px-4 py-2 rounded-lg inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour à la connexion
          </Link>
        </header>
        <main className="max-w-4xl w-full mx-auto px-4 py-10 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              Nous joindre
            </h1>
            <p className="text-sm text-[#6B7280] mt-1">
              Besoin d&apos;un accès ou d&apos;assistance ? Contactez directement un conseiller BestCash.
            </p>
          </div>
          {contactCards}
        </main>
      </div>
    );
  }

  return (
    <AppShell mode="client">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Nous joindre
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Notre équipe dédiée BestCash vous accompagne 7j/7.
          </p>
        </div>

        {contactCards}

        <form onSubmit={handleSubmit} className="card-fintech rounded-2xl p-6 sm:p-7 space-y-4">
          <h2 className="text-base font-extrabold text-[#111827]">
            Envoyer un message sécurisé ({activeAccount.accountNumber})
          </h2>

          <div>
            <label htmlFor="sup-subject" className="block text-sm font-bold text-[#111827] mb-1.5">
              Objet de votre demande
            </label>
            <select
              id="sup-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#111827]"
            >
              <option>Question sur un virement</option>
              <option>Plafond carte prépayée VISA</option>
              <option>Sécurité &amp; accès au compte</option>
              <option>Autre demande</option>
            </select>
          </div>

          <div>
            <label htmlFor="sup-msg" className="block text-sm font-bold text-[#111827] mb-1.5">
              Message
            </label>
            <textarea
              id="sup-msg"
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Décrivez votre besoin..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#111827]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-orange-cta text-white font-extrabold text-sm px-6 py-2.5 rounded-xl shadow-md shadow-[#F58220]/25 inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Envoyer
            </button>
          </div>
        </form>

        {myMessages.length > 0 && (
          <section className="card-fintech rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#111827]">
              Mes échanges récents ({myMessages.length})
            </h2>
            <div className="space-y-3">
              {myMessages.map((m) => (
                <div key={m.id} className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#111827]">{m.subject}</span>
                    <span className="text-[11px] font-bold text-[#6B7280]">
                      {m.status === "replied" ? "Répondu" : "En attente"}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280]">{m.message}</p>
                  {m.reply && (
                    <div className="rounded-lg bg-[#111827] text-[#FFFFFF] p-3 text-xs space-y-1">
                      <p className="font-bold text-[#F59E0B]">
                        Réponse BestCash {m.repliedAt ? `· ${m.repliedAt}` : ""}
                      </p>
                      <p>{m.reply}</p>
                    </div>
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
