"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import {
  X,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  Copy,
  CheckCircle2,
  Clock,
  XCircle,
  Headphones,
  ShieldCheck,
  FileDown,
} from "lucide-react";
import { useBestCash, type Transaction } from "@/lib/store";
import { formatCurrency, t } from "@/lib/i18n";
import { downloadTransactionReceiptPdf } from "@/lib/pdf";

interface TransactionDetailDrawerProps {
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionDetailDrawer({
  transaction,
  onClose,
}: TransactionDetailDrawerProps) {
  const { locale, hideBalances, activeAccount, notify } = useBestCash();

  useEffect(() => {
    if (!transaction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [transaction, onClose]);

  if (!transaction) return null;

  const isPositive = transaction.amount > 0;

  const copyRef = async () => {
    try {
      await navigator.clipboard.writeText(transaction.reference);
    } catch {
      // ignore
    }
    notify(`Référence ${transaction.reference} copiée.`, "success");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-drawer-title"
    >
      <div
        className="fixed inset-0 bg-[#0E1012]/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto">
        <div>
          {/* Top Navy Header */}
          <div className="bg-navy-sidebar text-white px-6 py-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#DEC073]">
                Détail de l&apos;opération
              </p>
              <h2 id="tx-drawer-title" className="text-base font-extrabold mt-0.5">
                {transaction.label}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le détail de la transaction"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Amount Hero */}
          <div className="px-6 py-6 bg-[#F8F8F6] border-b border-slate-200/80 text-center space-y-2.5">
            <div
              className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                transaction.type === "card_payment"
                  ? "bg-indigo-100 text-indigo-700"
                  : isPositive
                  ? "bg-emerald-100 text-emerald-700"
                  : "bg-orange-100 text-[#B4340F]"
              }`}
            >
              {transaction.type === "card_payment" ? (
                <CreditCard className="w-6 h-6" />
              ) : isPositive ? (
                <ArrowDownLeft className="w-6 h-6" />
              ) : (
                <ArrowUpRight className="w-6 h-6" />
              )}
            </div>

            <p
              className={`font-mono text-3xl font-extrabold ${
                isPositive ? "text-emerald-700" : "text-[#141619]"
              }`}
            >
              {hideBalances
                ? "••• •••,•• €"
                : `${isPositive ? "+" : ""}${formatCurrency(transaction.amount, locale, activeAccount.currency || "EUR")}`}
            </p>

            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  transaction.status === "approved"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : transaction.status === "pending"
                    ? "bg-amber-50 text-amber-800 border border-amber-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {transaction.status === "approved" ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : transaction.status === "pending" ? (
                  <Clock className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {transaction.status === "approved"
                  ? t(locale, "statusApproved")
                  : transaction.status === "pending"
                  ? t(locale, "statusPending")
                  : t(locale, "statusRejected")}
              </span>
            </div>
          </div>

          {/* Metadata Rows */}
          <div className="p-6 space-y-3 text-sm">
            {[
              {
                label: isPositive ? "Émetteur" : "Bénéficiaire / Commerçant",
                value: transaction.counterparty,
              },
              ...(transaction.counterpartyIban
                ? [{ label: "IBAN contrepartie", value: transaction.counterpartyIban, mono: true }]
                : []),
              { label: "Date et heure", value: transaction.date },
              {
                label: "Catégorie",
                value: transaction.category || "Opération bancaire",
              },
              {
                label: "Compte concerné",
                value: `${activeAccount.fullName} (•••• ${activeAccount.cardLast4})`,
              },
              { label: "Référence", value: transaction.reference, mono: true },
              ...(transaction.rejectionReason
                ? [{ label: "Motif du rejet", value: transaction.rejectionReason }]
                : []),
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 last:border-0"
              >
                <span className="text-xs font-semibold text-[#575C63] shrink-0">
                  {row.label}
                </span>
                <span
                  className={`text-xs sm:text-sm font-bold text-[#141619] text-right break-all ${
                    row.mono ? "font-mono" : ""
                  }`}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="p-6 border-t border-slate-100 bg-[#FAFAFA] space-y-2.5">
          <button
            type="button"
            onClick={() => downloadTransactionReceiptPdf(transaction, activeAccount, locale)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-orange-cta text-white px-4 py-2.5 text-xs font-extrabold cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            Télécharger le reçu PDF
          </button>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={copyRef}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#141619] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copier référence
            </button>
            <Link
              href="/support"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141619] hover:bg-[#22262B] px-4 py-2.5 text-xs font-bold text-white"
            >
              <Headphones className="w-3.5 h-3.5 text-[#DEC073]" />
              Signaler / Aide
            </Link>
          </div>
          <p className="text-[11px] text-[#575C63] flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#B8923A]" />
            Opération protégée par BestCash SSL/TLS
          </p>
        </div>
      </div>
    </div>
  );
}
