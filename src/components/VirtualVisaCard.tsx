"use client";

import React, { useState } from "react";
import {
  RotateCw,
  Eye,
  EyeOff,
  Copy,
  Check,
  Building2,
  X,
  Wifi,
  ShieldCheck,
  FileDown,
} from "lucide-react";
import { useBestCash } from "@/lib/store";
import { downloadRibPdf } from "@/lib/pdf";

export function VirtualVisaCard() {
  const { activeAccount, notify } = useBestCash();
  const [flipped, setFlipped] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [copiedIban, setCopiedIban] = useState(false);
  const [ribOpen, setRibOpen] = useState(false);

  const maskedCardNumber = `••••  ••••  ••••  ${activeAccount.cardLast4}`;

  const copyText = async (text: string, label: string, markIban = false) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback if clipboard API is unavailable
    }
    if (markIban) {
      setCopiedIban(true);
      setTimeout(() => setCopiedIban(false), 2000);
    }
    notify(`${label} copié dans le presse-papiers.`, "success");
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 3D Flip Container */}
      <div className="relative h-[220px] w-full [perspective:1200px]">
        <div
          className={`relative h-full w-full transition-transform duration-700 [transform-style:preserve-3d] ${
            flipped ? "[transform:rotateY(180deg)]" : ""
          }`}
        >
          {/* RECTO */}
          <div className="absolute inset-0 rounded-xl p-5 sm:p-6 bg-[#141619] text-white border border-[#C5A24D]/60 shadow-md flex flex-col justify-between overflow-hidden [backface-visibility:hidden]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#DEC073]">
                  Carte Prépayée
                </p>
                <p className="text-sm font-extrabold tracking-wide text-white mt-0.5">
                  BESTCASH PLATINUM
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Wifi className="w-4 h-4 text-[#DEC073]/80 rotate-90" aria-hidden="true" />
                <span className="text-xl font-black italic tracking-wider text-white">VISA</span>
              </div>
            </div>

            <div className="relative z-10">
              <div className="w-10 h-7 rounded-md bg-gradient-to-br from-[#F7E5AE] via-[#B8923A] to-[#946716] mb-3.5 shadow-inner border border-white/20" />
              <p className="font-mono text-base sm:text-lg tracking-[0.18em] text-white/95">
                {revealed ? activeAccount.accountNumber : maskedCardNumber}
              </p>
            </div>

            <div className="flex items-end justify-between text-xs relative z-10">
              <div className="min-w-0 pr-2">
                <p className="text-[9.5px] uppercase tracking-widest text-slate-400">Titulaire</p>
                <p className="font-bold tracking-wider text-[#E8D59E] mt-0.5 truncate">
                  {activeAccount.fullName}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[9.5px] uppercase tracking-widest text-slate-400">Expire</p>
                <p className="font-mono font-bold text-white mt-0.5">{activeAccount.cardExpiry}</p>
              </div>
            </div>
          </div>

          {/* VERSO */}
          <div className="absolute inset-0 rounded-xl bg-[#0E1012] text-white border border-[#C5A24D]/60 shadow-md flex flex-col justify-between overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="mt-5 h-10 w-full bg-[#020710]/90 border-y border-white/10" />

            <div className="px-5 sm:px-6 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex-1 h-8 rounded-md bg-gradient-to-r from-slate-200 to-slate-300 px-3 flex items-center justify-between text-[#141619]">
                  <span className="text-[10px] italic font-semibold opacity-70">
                    Signature autorisée
                  </span>
                  <span className="font-mono text-xs font-extrabold tracking-widest">
                    CVV: {revealed ? activeAccount.cardCvv : "•••"}
                  </span>
                </div>
              </div>

              <div className="text-[10.5px] text-slate-300 space-y-0.5">
                <p className="font-mono truncate text-[#E8D59E]">
                  IBAN : {activeAccount.iban}
                </p>
                <p className="text-slate-400">
                  BIC : <span className="font-mono text-slate-200">{activeAccount.bic}</span> · Support 24/7 : +33 1 86 47 99 99
                </p>
              </div>
            </div>

            <div className="px-5 sm:px-6 pb-4 flex items-center justify-between text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1 text-[#DEC073]">
                <ShieldCheck className="w-3.5 h-3.5" />
                3D-Secure v2 actif
              </span>
              <span className="font-black italic text-sm text-white/80">VISA</span>
            </div>
          </div>
        </div>
      </div>

      {/* Card Action Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => setFlipped((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#B8923A] px-2.5 py-2 text-xs font-bold text-[#141619] shadow-2xs transition-colors cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5 text-[#B4340F]" />
          {flipped ? "Recto" : "Verso"}
        </button>

        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#B8923A] px-2.5 py-2 text-xs font-bold text-[#141619] shadow-2xs transition-colors cursor-pointer"
        >
          {revealed ? (
            <>
              <EyeOff className="w-3.5 h-3.5 text-[#575C63]" />
              Masquer
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-[#B8923A]" />
              Afficher
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => copyText(activeAccount.iban, "IBAN", true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#B8923A] px-2.5 py-2 text-xs font-bold text-[#141619] shadow-2xs transition-colors cursor-pointer"
        >
          {copiedIban ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              Copié
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-[#141619]" />
              IBAN
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setRibOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141619] hover:bg-[#22262B] px-2.5 py-2 text-xs font-bold text-[#E8D59E] shadow-2xs transition-colors cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5" />
          RIB
        </button>
      </div>

      {/* RIB Modal */}
      {ribOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rib-modal-title"
        >
          <div
            className="fixed inset-0 bg-[#0E1012]/70 backdrop-blur-xs"
            onClick={() => setRibOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-navy-sidebar px-6 py-4 flex items-center justify-between text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#DEC073]">
                  Relevé d&apos;Identité Bancaire
                </p>
                <h3 id="rib-modal-title" className="text-base font-extrabold mt-0.5">
                  Coordonnées du compte BestCash
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRibOpen(false)}
                aria-label="Fermer le RIB"
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3.5 text-sm">
              {[
                { label: "Titulaire", value: activeAccount.fullName },
                { label: "IBAN", value: activeAccount.iban, mono: true },
                { label: "BIC / SWIFT", value: activeAccount.bic, mono: true },
                { label: "Numéro de compte", value: activeAccount.accountNumber, mono: true },
                { label: "Établissement", value: "BestCash Banque & Finance — Paris, France" },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#F8F8F6] border border-slate-200/80 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#575C63]">
                      {row.label}
                    </p>
                    <p
                      className={`text-sm font-extrabold text-[#141619] mt-0.5 break-all ${
                        row.mono ? "font-mono" : ""
                      }`}
                    >
                      {row.value}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(row.value, row.label)}
                    aria-label={`Copier ${row.label}`}
                    className="shrink-0 p-2 rounded-lg text-[#575C63] hover:text-[#141619] hover:bg-white border border-transparent hover:border-slate-200 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => downloadRibPdf(activeAccount)}
                  className="bg-[#141619] hover:bg-[#22262B] text-[#E8D59E] font-extrabold text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  Télécharger RIB PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      `Titulaire: ${activeAccount.fullName}\nIBAN: ${activeAccount.iban}\nBIC: ${activeAccount.bic}\nCompte: ${activeAccount.accountNumber}`,
                      "RIB complet"
                    )
                  }
                  className="bg-orange-cta text-white font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  Copier tout le RIB
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
