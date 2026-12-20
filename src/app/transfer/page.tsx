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
    activeAccount,
    transactions,
    createTransfer,
    notify,
  } = useBestCash();

  const [beneficiary, setBeneficiary] = useState("");
  const [iban, setIban] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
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
    setOtpError("");
    setOtpOpen(true);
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
        saveBeneficiary: false,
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
      saveBeneficiary: false,
      otpCode: otpCode.trim(),
    });

    if (res.ok) {
      setOtpOpen(false);
      clearPendingOtp();
      setSuccess(true);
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
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
            Transfert d&apos;argent
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Saisissez manuellement les informations du bénéficiaire et confirmez votre virement avec validation sécurisée OTP.
          </p>
        </div>

        {pendingOtp && !otpOpen && (
          <div
            role="status"
            className="rounded-2xl border border-[#F58220]/40 bg-orange-50/60 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#111827] text-[#F59E0B] flex items-center justify-center shrink-0">
                <KeyRound className="w-4.5 h-4.5" />
              </div>
              <div className="text-xs space-y-0.5">
                <p className="font-extrabold text-[#111827] text-sm">
                  Code de validation en attente
                </p>
                <p className="text-[#6B7280]">
                  Virement vers{" "}
                  <strong className="text-[#111827]">{pendingOtp.beneficiary.toUpperCase()}</strong>{" "}
                  ({formatCurrency(parseFloat(pendingOtp.amount.replace(",", ".")) || 0, locale, cur)}).
                  Dès que votre conseiller vous a communiqué le code, saisissez-le sans en générer un nouveau.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={clearPendingOtp}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={reopenPendingOtpModal}
                className="bg-[#111827] hover:bg-[#1F2937] text-white font-extrabold text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#F59E0B]" />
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
              <label htmlFor="tx-beneficiary" className="block text-sm font-bold text-[#111827] mb-1.5">
                Nom du bénéficiaire <span className="text-red-600">*</span>
              </label>
              <input
                id="tx-beneficiary"
                type="text"
                required
                value={beneficiary}
                onChange={(e) => setBeneficiary(e.target.value)}
                placeholder="Ex : SOCIÉTÉ DUPONT SARL"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#111827]"
              />
            </div>

            <div>
              <label htmlFor="tx-iban" className="block text-sm font-bold text-[#111827] mb-1.5">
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
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono text-[#111827]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="tx-amount" className="block text-sm font-bold text-[#111827] mb-1.5">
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
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono font-bold text-[#111827]"
                />
              </div>
              <div>
                <label htmlFor="tx-ref" className="block text-sm font-bold text-[#111827] mb-1.5">
                  Motif / Référence
                </label>
                <input
                  id="tx-ref"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Facture #2025-041"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#111827]"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
              {pendingOtp && (
                <button
                  type="button"
                  onClick={reopenPendingOtpModal}
                  className="rounded-xl border border-[#111827] bg-white hover:bg-[#F9FAFB] text-[#111827] font-extrabold text-sm px-5 py-3 inline-flex items-center gap-2 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 text-[#F58220]" />
                  J&apos;ai déjà mon code
                </button>
              )}
              <button
                type="submit"
                disabled={otpSending}
                className="bg-orange-cta text-white font-extrabold text-sm px-6 py-3 rounded-xl shadow-md shadow-[#F58220]/25 inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {otpSending ? "Génération du code..." : "Demander le code de validation"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Live Summary Side Card */}
          <aside className="rounded-2xl p-6 flex flex-col justify-between space-y-5 bg-navy-sidebar text-white border border-[#F58220]/35 shadow-xl">
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#F59E0B]">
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
                  <span className="font-mono font-bold text-[#F58220]">
                    -{maskMoney(numericAmount)}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-slate-200 font-semibold">Solde estimé après</span>
                  <span className="font-mono font-extrabold text-[#FCD34D]">
                    {maskMoney(Math.max(0, remaining))}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-white/6 border border-white/10 p-3.5 text-xs text-slate-300 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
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
            className="fixed inset-0 bg-[#111827]/70 backdrop-blur-xs"
            onClick={() => setOtpOpen(false)}
          />
          <form
            onSubmit={handleConfirmOtp}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="bg-navy-sidebar text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4.5 h-4.5 text-[#F59E0B]" />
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
              <div className="rounded-xl bg-[#F9FAFB] border border-slate-200 p-3.5 text-xs space-y-1">
                <p className="text-[#6B7280]">
                  Bénéficiaire : <strong className="text-[#111827]">{beneficiary.toUpperCase()}</strong>
                </p>
                <p className="text-[#6B7280]">
                  Montant :{" "}
                  <strong className="font-mono text-[#F58220]">
                    {formatCurrency(numericAmount, locale, cur)}
                  </strong>
                </p>
              </div>

              <div className="rounded-xl bg-orange-50/70 border border-orange-200 px-3.5 py-3 text-xs text-[#111827] space-y-1">
                <p className="font-bold">Code généré pour votre conseiller BestCash</p>
                <p className="text-[#6B7280] leading-relaxed">
                  Un code de sécurité à 6 chiffres a été transmis à votre administrateur (valable 15 minutes).
                  Contactez votre conseiller pour obtenir ce code, puis saisissez-le ci-dessous.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="otp-input" className="block text-xs font-bold text-[#111827]">
                    Code de validation (6 chiffres)
                  </label>
                  <button
                    type="button"
                    disabled={otpSending}
                    onClick={requestTransferOtp}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#F58220] hover:text-[#E06D0B] cursor-pointer disabled:opacity-50"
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
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.4em] text-[#111827]"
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
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-[#111827] cursor-pointer"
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
