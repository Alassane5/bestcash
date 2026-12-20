"use client";

import React from "react";
import { LOCALES, type Locale } from "@/lib/i18n";
import { useBestCash } from "@/lib/store";

export function FlagIcon({ code, className = "w-5 h-3.5" }: { code: Locale; className?: string }) {
  switch (code) {
    case "fr":
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-xs shrink-0`} aria-hidden="true">
          <rect width="8" height="16" fill="#002395" />
          <rect x="8" width="8" height="16" fill="#FFFFFF" />
          <rect x="16" width="8" height="16" fill="#ED2939" />
        </svg>
      );
    case "en":
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-xs shrink-0`} aria-hidden="true">
          <rect width="24" height="16" fill="#012169" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#FFF" strokeWidth="3" />
          <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
          <path d="M12 0V16M0 8H24" stroke="#FFF" strokeWidth="5" />
          <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.8" />
        </svg>
      );
    case "de":
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-xs shrink-0`} aria-hidden="true">
          <rect width="24" height="5.33" fill="#000000" />
          <rect y="5.33" width="24" height="5.33" fill="#DD0000" />
          <rect y="10.66" width="24" height="5.34" fill="#FFCE00" />
        </svg>
      );
    case "es":
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-xs shrink-0`} aria-hidden="true">
          <rect width="24" height="4" fill="#AA151B" />
          <rect y="4" width="24" height="8" fill="#F1BF00" />
          <rect y="12" width="24" height="4" fill="#AA151B" />
        </svg>
      );
    case "nl":
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-xs shrink-0`} aria-hidden="true">
          <rect width="24" height="5.33" fill="#AE1C28" />
          <rect y="5.33" width="24" height="5.33" fill="#FFFFFF" />
          <rect y="10.66" width="24" height="5.34" fill="#21468B" />
        </svg>
      );
    case "pt":
      return (
        <svg viewBox="0 0 24 16" className={`${className} rounded-[2px] shadow-xs shrink-0`} aria-hidden="true">
          <rect width="9.5" height="16" fill="#006600" />
          <rect x="9.5" width="14.5" height="16" fill="#FF0000" />
          <circle cx="9.5" cy="8" r="3" fill="#FFCC00" />
        </svg>
      );
  }
}

interface LanguageSelectorProps {
  codes?: Locale[];
  variant?: "flags" | "pills";
}

export function LanguageSelector({
  codes = ["fr", "en", "de", "es"],
  variant = "flags",
}: LanguageSelectorProps) {
  const { locale, setLocale } = useBestCash();
  const items = LOCALES.filter((item) => codes.includes(item.code));

  return (
    <div className="inline-flex items-center gap-1.5" role="group" aria-label="Sélecteur de langue">
      {items.map((item) => {
        const active = locale === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => setLocale(item.code)}
            aria-pressed={active}
            aria-label={item.label}
            title={item.label}
            className={`inline-flex items-center gap-1.5 rounded-lg transition-all cursor-pointer ${
              variant === "pills"
                ? `px-2.5 py-1.5 text-xs font-semibold border ${
                    active
                      ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm"
                      : "bg-white/90 text-[#0F172A] border-[#0F172A]/15 hover:border-[#2563EB]"
                  }`
                : `p-1.5 border ${
                    active
                      ? "border-[#1D4ED8] bg-[#1D4ED8]/10 ring-1 ring-[#1D4ED8]/40 scale-105"
                      : "border-slate-200 bg-white hover:border-[#2563EB]"
                  }`
            }`}
          >
            <FlagIcon code={item.code} />
            {variant === "pills" && <span>{item.short}</span>}
          </button>
        );
      })}
    </div>
  );
}
