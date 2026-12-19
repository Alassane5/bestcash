"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Send,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  KeyRound,
  RefreshCw,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useBestCash } from "@/lib/store";
import { formatCurrency } from "@/lib/i18n";

interface PendingOtpDraft {
  beneficiary: string;
  iban: string;
  amount: string;
  reference: string;
  saveBeneficiary: boolean;
  expiresAt: number;
}

export default function TransferPage() {
  const {
    locale,
    hideBalances,
    recipientAccounts,
    activeAccount,
    transactions,
    beneficiaries,
    createTransfer,
    notify,
  } = useBestCash();

  const [selectedPresetAccount, setSelectedPresetAccount] = useState("");
  const [beneficiary, setBeneficiary] = useState("");
  const [iban, setIban] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [saveBeneficiary, setSaveBeneficiary] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Admin-issued OTP 2-step confirmation modal
  const [otpOpen, setOtpOpen] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpError, setOtpError] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [pendingOtp, setPendingOtp] = useState<PendingOtpDraft | null>(null);

  const storageKey = `bestcash_pending_otp_${activeAccount.id}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        setPendingOtp(null);
        return;
      }
      const parsed = JSON.parse(raw) as PendingOtpDraft;
      if (!parsed?.expiresAt || parsed.expiresAt <= Date.now()) {
        window.localStorage.removeItem(storageKey);
        setPendingOtp(null);
        return;
      }
      setPendingOtp(parsed);
      setBeneficiary((prev) => prev || parsed.beneficiary);
      setIban((prev) => prev || parsed.iban);
      setAmount((prev) => prev || parsed.amount);
      setReference((prev) => prev || parsed.reference);
      setSaveBeneficiary(parsed.saveBeneficiary);
    } catch {
      setPendingOtp(null);
    }
  }, [storageKey]);

  const clearPendingOtp = () => {
    setPendingOtp(null);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
  };

  const reopenPendingOtpModal = () => {
    if (!pendingOtp) return;
    if (pendingOtp.expiresAt <= Date.now()) {
      clearPendingOtp();
      setError("Votre précédent code de validation a expiré. Veuillez en demander un nouveau.");
      return;
    }
    setBeneficiary(pendingOtp.beneficiary);
    setIban(pendingOtp.iban);
    setAmount(pendingOtp.amount);
    setReference(pendingOtp.reference);
    setSaveBeneficiary(pendingOtp.saveBeneficiary);
    setOtpError("");
    setOtpOpen(true);
  };

  const otherAccounts = recipientAccounts;

  const handleSelectAccountPreset = (value: string) => {
    setSelectedPresetAccount(value);
    if (!value) return;
    if (value.startsWith("acc:")) {
      const targetId = value.slice(4);
      const found = otherAccounts.find((a) => a.id === targetId);
      if (found) {
        setBeneficiary(found.fullName);
        setIban(found.iban);
      }
    } else if (value.startsWith("ben:")) {
      const targetId = value.slice(4);
      const found = beneficiaries.find((b) => b.id === targetId);
      if (found) {
        setBeneficiary(found.name);
        setIban(found.iban);
      }
    }
  };

  const pendingOutgoing = transactions
    .filter(
      (tx) =>
        tx.accountId === activeAccount.id &&
        tx.status === "pending" &&
        tx.amount < 0
    )
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  const availableBalance = Math.max(0, activeAccount.balance - pendingOutgoing);
  const numericAmount = parseFloat(amount.replace(",", ".")) || 0;
  const remaining = availableBalance - numericAmount;

  const cur = activeAccount.currency || "EUR";
  const maskMoney = (v: number) =>
    hideBalances ? "••• •••,••" : formatCurrency(v, locale, cur);

  const requestTransferOtp = async () => {
    setOtpSending(true);
    setOtpError("");
    try {
      const res = await fetch("/api/transfers/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: activeAccount.id,
          beneficiary: beneficiary.trim(),
          amount: numericAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Impossible de générer le code de validation.");
        return false;
      }
      const draft: PendingOtpDraft = {
        beneficiary: beneficiary.trim(),
        iban: iban.trim(),
        amount,
        reference: reference.trim(),
        saveBeneficiary,
        expiresAt: Date.now() + Number(data.expiresInSeconds || 900) * 1000,
      };
      setPendingOtp(draft);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(draft));
      } catch {
        // ignore storage errors
      }
      notify("Demande de code transmise à votre conseiller BestCash.", "info");
      return true;
    } catch {
      setError("Erreur réseau lors de la demande de code de validation.");
      return false;
    } finally {
      setOtpSending(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (activeAccount.status === "suspended") {
      setError("Votre compte est désactivé. Réactivez-le pour effectuer un virement.");
      return;
    }
    if (!beneficiary.trim() || iban.replace(/\s/g, "").length < 14) {
      setError("Veuillez saisir un bénéficiaire et un IBAN valide (minimum 14 caractères).");
      return;
    }
    if (numericAmount <= 0 || numericAmount > availableBalance) {
      setError(
        `Le montant doit être supérieur à 0 et inférieur ou égal à votre solde disponible (${formatCurrency(
          availableBalance,
          locale,
          cur
        )}).`
      );
      return;
    }

    setOtpCode("");
    setOtpError("");
    const sent = await requestTransferOtp();
    if (sent) setOtpOpen(true);
  };

  const handleConfirmOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError("");
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setOtpError("Veuillez saisir le code de sécurité à 6 chiffres fourni par votre conseiller.");
      return;
    }

    const res = await createTransfer({
      beneficiary: beneficiary.trim(),
      iban: iban.trim(),
      amount: numericAmount,
      reference: reference.trim() || `VIR-${Date.now().toString().slice(-5)}`,
      saveBeneficiary,
      otpCode: otpCode.trim(),
    });

    if (res.ok) {
      setOtpOpen(false);
      clearPendingOtp();
      setSuccess(true);
      setSelectedPresetAccount("");
      setBeneficiary("");
      setIban("");
      setAmount("");
      setReference("");
      formRef.current?.reset();
    } else {
      setOtpError(res.error || "Code de sécurité invalide ou expiré.");
    }
  };

  return (
    <AppShell mode="client">
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#141619] tracking-tight">
            Transfert d&apos;argent
          </h1>
          <p className="text-sm text-[#575C63] mt-1">
            Sélectionnez un bénéficiaire enregistré ou saisissez un nouvel IBAN avec validation sécurisée OTP.
          </p>
        </div>

        {pendingOtp && !otpOpen && (
          <div
            role="status"
            className="rounded-2xl border border-[#B8923A] bg-amber-50/70 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#141619] text-[#DEC073] flex items-center justify-center shrink-0">
                <KeyRound className="w-4.5 h-4.5" />
              </div>
              <div className="text-xs space-y-0.5">
                <p className="font-extrabold text-[#141619] text-sm">
                  Code de validation en attente
                </p>
                <p className="text-[#575C63]">
                  Virement vers{" "}
                  <strong className="text-[#141619]">{pendingOtp.beneficiary.toUpperCase()}</strong>{" "}
                  ({formatCurrency(parseFloat(pendingOtp.amount.replace(",", ".")) || 0, locale, cur)}).
                  Dès que votre conseiller vous a communiqué le code, saisissez-le sans en générer un nouveau.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={clearPendingOtp}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#575C63] hover:text-[#141619] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={reopenPendingOtpModal}
                className="bg-[#141619] hover:bg-[#2A2E33] text-white font-extrabold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#DEC073]" />
                Saisir mon code OTP
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            ref={formRef}
            onSubmit={handleRequestOtp}
            className="lg:col-span-2 card-fintech rounded-2xl p-6 sm:p-7 space-y-5"
          >
            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Virement confirmé par OTP ! Votre ordre est en cours de traitement par BestCash.
                </span>
                <Link href="/transfers" className="underline font-extrabold">
                  Voir dans mon historique →
                </Link>
              </div>
            )}

            <div>
              <label htmlFor="tx-account-select" className="block text-sm font-bold text-[#141619] mb-1.5">
                Sélectionner un compte destinataire{" "}
                <span className="text-xs font-medium text-[#575C63]">(optionnel)</span>
              </label>
              <select
                id="tx-account-select"
                value={selectedPresetAccount}
                onChange={(e) => handleSelectAccountPreset(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-[#F8F8F6] focus:bg-white px-3.5 py-2.5 text-sm text-[#141619] cursor-pointer"
              >
                <option value="">— Saisie manuelle d&apos;un bénéficiaire —</option>
                {otherAccounts.length > 0 && (
                  <optgroup label="Comptes BestCash">
                    {otherAccounts.map((acc) => (
                      <option key={acc.id} value={`acc:${acc.id}`}>
                        {acc.fullName} ({acc.accountNumber})
                      </option>
                    ))}
                  </optgroup>
                )}
                {beneficiaries.length > 0 && (
                  <optgroup label="Bénéficiaires enregistrés">
                    {beneficiaries.map((ben) => (
                      <option key={ben.id} value={`ben:${ben.id}`}>
                        {ben.name} — {ben.iban.slice(0, 19)}…
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="tx-beneficiary" className="block text-sm font-bold text-[#141619] mb-1.5">
                Nom du bénéficiaire <span className="text-red-600">*</span>
              </label>
              <input
                id="tx-beneficiary"
                type="text"
                required
                value={beneficiary}
                onChange={(e) => setBeneficiary(e.target.value)}
                placeholder="Ex : SOCIÉTÉ DUPONT SARL"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#141619]"
              />
            </div>

            <div>
              <label htmlFor="tx-iban" className="block text-sm font-bold text-[#141619] mb-1.5">
                IBAN / Numéro de compte bénéficiaire <span className="text-red-600">*</span>
              </label>
              <input
                id="tx-iban"
                type="text"
                required
                spellCheck={false}
                value={iban}
                onChange={(e) => setIban(e.target.value.toUpperCase())}
                placeholder="FR76 3000 6000 0112 3456 7890 189"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-[#141619]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tx-amount" className="block text-sm font-bold text-[#141619] mb-1.5">
                  Montant ({cur}) <span className="text-red-600">*</span>
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="2500.00"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-[#141619]"
                />
              </div>
              <div>
                <label htmlFor="tx-ref" className="block text-sm font-bold text-[#141619] mb-1.5">
                  Motif / Référence
                </label>
                <input
                  id="tx-ref"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Facture #2025-041"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#141619]"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#575C63] cursor-pointer">
              <input
                type="checkbox"
                checked={saveBeneficiary}
                onChange={(e) => setSaveBeneficiary(e.target.checked)}
                className="rounded border-slate-300 accent-[#B4340F] w-4 h-4"
              />
              Enregistrer ce bénéficiaire dans mon carnet
            </label>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
              {pendingOtp && (
                <button
                  type="button"
                  onClick={reopenPendingOtpModal}
                  className="rounded-xl border border-[#141619] bg-white hover:bg-[#F6F6F4] text-[#141619] font-extrabold text-sm px-5 py-3 inline-flex items-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[#B8923A]" />
                  J&apos;ai déjà mon code
                </button>
              )}
              <button
                type="submit"
                disabled={otpSending}
                className="bg-orange-cta text-white font-extrabold text-sm px-6 py-3 rounded-xl shadow-md shadow-[#B4340F]/25 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {otpSending ? "Génération du code..." : "Demander le code de validation"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Live Summary Side Card */}
          <aside className="rounded-2xl p-6 flex flex-col justify-between space-y-5 bg-navy-sidebar text-white border border-[#B8923A]/35 shadow-xl">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#DEC073]">
                Récapitulatif en direct
              </p>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center pb-2.5 border-b border-white/10">
                  <span className="text-slate-300">Solde comptable</span>
                  <span className="font-mono font-bold">{maskMoney(activeAccount.balance)}</span>
                </div>
                <div className="flex justify-between items-center pb-2.5 border-b border-white/10">
                  <span className="text-slate-300">En attente de validation</span>
                  <span className="font-mono font-bold text-amber-300">
                    {pendingOutgoing > 0 ? `-${maskMoney(pendingOutgoing)}` : maskMoney(0)}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2.5 border-b border-white/10">
                  <span className="text-slate-200 font-semibold">Solde disponible</span>
                  <span className="font-mono font-extrabold text-white">
                    {maskMoney(availableBalance)}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2.5 border-b border-white/10">
                  <span className="text-slate-300">Montant du virement</span>
                  <span className="font-mono font-bold text-[#B4340F]">
                    -{maskMoney(numericAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-200 font-semibold">Solde estimé après</span>
                  <span className="font-mono font-extrabold text-[#E8D59E]">
                    {maskMoney(Math.max(0, remaining))}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white/6 border border-white/10 p-3.5 text-xs text-slate-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#DEC073] shrink-0 mt-0.5" />
              <span>
                Validation forte par code de sécurité 6 chiffres transmis par votre conseiller BestCash + contrôle conformité.
              </span>
            </div>
          </aside>
        </div>
      </div>

      {/* OTP Confirmation Modal */}
      {otpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="otp-modal-title"
        >
          <div
            className="fixed inset-0 bg-[#0E1012]/70 backdrop-blur-xs"
            onClick={() => setOtpOpen(false)}
          />
          <form
            onSubmit={handleConfirmOtp}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-navy-sidebar text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4.5 h-4.5 text-[#DEC073]" />
                <h2 id="otp-modal-title" className="text-sm font-extrabold">
                  Code de validation (OTP)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOtpOpen(false)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-xl bg-[#F8F8F6] border border-slate-200 p-3.5 text-xs space-y-1">
                <p className="text-[#575C63]">
                  Bénéficiaire : <strong className="text-[#141619]">{beneficiary.toUpperCase()}</strong>
                </p>
                <p className="text-[#575C63]">
                  Montant :{" "}
                  <strong className="font-mono text-[#B4340F]">
                    {formatCurrency(numericAmount, locale, cur)}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 px-3.5 py-3 text-xs text-[#141619] space-y-1">
                <p className="font-bold">Code généré pour votre conseiller BestCash</p>
                <p className="text-[#575C63] leading-relaxed">
                  Un code de sécurité à 6 chiffres a été transmis à votre administrateur (valable 15 minutes).
                  Contactez votre conseiller pour obtenir ce code, puis saisissez-le ci-dessous.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="otp-input" className="block text-xs font-bold text-[#141619]">
                    Code de validation (6 chiffres)
                  </label>
                  <button
                    type="button"
                    disabled={otpSending}
                    onClick={requestTransferOtp}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B4340F] hover:text-[#932809] cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${otpSending ? "animate-spin" : ""}`} />
                    Générer un nouveau code
                  </button>
                </div>
                <input
                  id="otp-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.4em] text-[#141619]"
                />
                {otpError && (
                  <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {otpError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setOtpOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-[#141619] cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="bg-orange-cta text-white font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-sm cursor-pointer"
                >
                  Confirmer le virement
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
