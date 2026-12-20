"use client";

import React, { useState } from "react";
import {
  Lock,
  KeyRound,
  Power,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Eye,
  EyeOff,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useBestCash } from "@/lib/store";

export default function AccountManagementPage() {
  const { activeAccount, toggleAccountStatus, updateAccountSettings, notify } = useBestCash();
  const cardFrozen = Boolean(activeAccount.cardFrozen);
  const contactless = activeAccount.contactless ?? true;
  const international = activeAccount.international ?? true;

  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);

  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8 || newPwd !== confirmPwd) {
      notify("Vérifiez que le nouveau mot de passe fait au moins 8 caractères et correspond.", "error");
      return;
    }
    const res = await updateAccountSettings(activeAccount.id, {
      currentPassword: currentPwd,
      newPassword: newPwd,
    });
    if (res.ok) {
      setCurrentPwd("");
      setNewPwd("");
      setConfirmPwd("");
      notify("Votre mot de passe a été mis à jour avec succès.", "success");
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      notify("Le nouveau code PIN doit contenir exactement 4 chiffres.", "error");
      return;
    }
    const res = await updateAccountSettings(activeAccount.id, {
      oldPin,
      newPin,
    });
    if (res.ok) {
      setOldPin("");
      setNewPin("");
      notify("Votre code PIN carte VISA a été modifié avec succès.", "success");
    }
  };

  return (
    <AppShell mode="client">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Gérer le compte
          </h1>
          <p className="text-sm text-[#475569] mt-1">
            Pilotez votre carte prépayée VISA, votre mot de passe, votre code PIN et le statut du compte.
          </p>
        </div>

        {/* Card Controls */}
        <section className="card-fintech rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-[#93C5FD] flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  Carte prépayée VISA •••• {activeAccount.cardLast4}
                </h2>
                <p className="text-xs text-[#475569]">
                  Contrôles instantanés de sécurité
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                cardFrozen
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              }`}
            >
              {cardFrozen ? "Carte gelée temporairement" : "Carte active"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                label: "Geler la carte",
                desc: "Bloque temporairement tout paiement",
                checked: cardFrozen,
                onToggle: async () => {
                  const res = await updateAccountSettings(activeAccount.id, {
                    cardFrozen: !cardFrozen,
                  });
                  if (res.ok) {
                    notify(!cardFrozen ? "Carte gelée temporairement." : "Carte débloquée.", "info");
                  }
                },
              },
              {
                label: "Paiement sans contact",
                desc: "Autoriser NFC jusqu'à 50 €",
                checked: contactless,
                onToggle: () =>
                  updateAccountSettings(activeAccount.id, { contactless: !contactless }),
              },
              {
                label: "Paiements internationaux",
                desc: "Utilisation hors zone Euro",
                checked: international,
                onToggle: () =>
                  updateAccountSettings(activeAccount.id, { international: !international }),
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200/80 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{item.label}</p>
                  <p className="text-xs text-[#475569] mt-0.5">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  onClick={item.onToggle}
                  className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                    item.checked ? "bg-[#1D4ED8]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      item.checked ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Password + PIN Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Modifier le mot de passe */}
          <form onSubmit={handlePasswordSubmit} className="card-fintech rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <Lock className="w-5 h-5 text-[#2563EB]" />
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Modifier le mot de passe
              </h2>
            </div>

            <div>
              <label htmlFor="pwd-current" className="block text-xs font-bold text-[#0F172A] mb-1">
                Mot de passe actuel
              </label>
              <input
                id="pwd-current"
                type={showPwd ? "text" : "password"}
                required
                autoComplete="current-password"
                value={currentPwd}
                onChange={(e) => setCurrentPwd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="pwd-new" className="block text-xs font-bold text-[#0F172A] mb-1">
                Nouveau mot de passe (min. 8 caractères)
              </label>
              <div className="relative">
                <input
                  id="pwd-new"
                  type={showPwd ? "text" : "password"}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label="Afficher ou masquer les mots de passe"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="pwd-confirm" className="block text-xs font-bold text-[#0F172A] mb-1">
                Confirmer le nouveau mot de passe
              </label>
              <input
                id="pwd-confirm"
                type={showPwd ? "text" : "password"}
                required
                autoComplete="new-password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold text-sm py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              Enregistrer le mot de passe
            </button>
          </form>

          {/* Changer le PIN + Désactiver le compte */}
          <div className="space-y-6">
            <form onSubmit={handlePinSubmit} className="card-fintech rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <KeyRound className="w-5 h-5 text-[#2563EB]" />
                <h2 className="text-base font-extrabold text-[#0F172A]">Changer le code PIN</h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pin-old" className="block text-xs font-bold text-[#0F172A] mb-1">
                    PIN actuel
                  </label>
                  <input
                    id="pin-old"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={oldPin}
                    onChange={(e) => setOldPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tracking-[0.4em] text-center"
                  />
                </div>
                <div>
                  <label htmlFor="pin-new" className="block text-xs font-bold text-[#0F172A] mb-1">
                    Nouveau PIN (4 chiffres)
                  </label>
                  <input
                    id="pin-new"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                    placeholder="••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono tracking-[0.4em] text-center"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-orange-cta text-white font-extrabold text-sm py-2.5 rounded-xl shadow-sm cursor-pointer"
              >
                Mettre à jour le PIN
              </button>
            </form>

            {/* Désactiver / Réactiver le compte */}
            <section className="card-fintech rounded-2xl p-6 border-red-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                  <Power className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0F172A]">
                    {activeAccount.status === "active"
                      ? "Désactiver le compte"
                      : "Réactiver le compte"}
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5">
                    {activeAccount.status === "active"
                      ? "Suspend immédiatement les virements et opérations carte."
                      : "Votre compte est suspendu. Cliquez pour le réactiver."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleAccountStatus(activeAccount.id)}
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  activeAccount.status === "active"
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white"
                }`}
              >
                {activeAccount.status === "active" ? (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Désactiver
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Réactiver
                  </>
                )}
              </button>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
