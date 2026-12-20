"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  CreditCard,
  ShieldCheck,
  Info,
  ArrowRight,
} from "lucide-react";
import { BestCashLogo } from "@/components/Logo";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useBestCash } from "@/lib/store";
import { t } from "@/lib/i18n";

export default function LoginPage() {
  const router = useRouter();
  const { locale, login, notify } = useBestCash();
  const [identifier, setIdentifier] = useState("mikell.anderson");
  const [password, setPassword] = useState("BestCash2025!");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      notify("Veuillez renseigner votre identifiant et votre mot de passe.", "error");
      return;
    }
    setSubmitting(true);
    const result = await login(identifier.trim(), password);
    setSubmitting(false);
    if (result.ok) {
      router.push(result.role === "ADMIN" ? "/admin" : "/");
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F9FAFB]">
      {/* Left BestCash Brand Panel (Desktop) — bestcash.me warm amber-orange gradient */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-[54%] relative flex-col justify-between p-12 text-white bg-gradient-to-br from-[#F59E0B] via-[#F58220] to-[#EA580C]">
        <div>
          <BestCashLogo variant="light" size="lg" />
        </div>

        <div className="max-w-lg space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/90">
            BestCash · Cartes VISA Prépayées
          </p>
          <h1 className="text-4xl xl:text-[42px] font-extrabold tracking-tight leading-[1.15] text-white">
            Fiables, Pratiques, Sécurisées.
          </h1>
          <p className="text-white/90 text-base leading-relaxed">
            Avec les cartes VISA prépayées BESTCASH, maîtrisez vos dépenses et vos virements en toute simplicité, partout dans le monde.
          </p>

          {/* Carte Agbonnon-inspired Black VISA Card Preview */}
          <div className="rounded-xl p-6 bg-[#111827] border border-[#F59E0B]/50 shadow-xl max-w-sm">
            <div className="flex items-center justify-between mb-8">
              <span className="text-xs font-extrabold tracking-[0.16em] text-[#F59E0B]">
                BESTCASH VISA
              </span>
              <span className="text-lg font-black italic tracking-wider text-white">VISA</span>
            </div>
            <p className="font-mono text-lg tracking-[0.18em] text-white/95 mb-6">
              4577 &nbsp;9300 &nbsp;3339 &nbsp;4829
            </p>
            <div className="flex items-end justify-between text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-gray-400">Titulaire</p>
                <p className="font-semibold tracking-wide text-white mt-0.5">
                  MIKELL JAMES ANDERSON
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest text-gray-400">Expire</p>
                <p className="font-mono font-semibold text-white mt-0.5">09/29</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-white/90">
          <ShieldCheck className="w-4 h-4 text-white" />
          <span>Connexion sécurisée SSL/TLS 256-bit · Protection VISA 3D-Secure</span>
        </div>
      </div>

      {/* Right Login Card Panel */}
      <div className="flex-1 flex flex-col justify-center items-center p-4 sm:p-8 bg-[#F9FAFB]">
        <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-[#E5E7EB] overflow-hidden">
          {/* Warm Cream Top Header matching bestcash.me navbar */}
          <div className="bg-[#FFFBF5] border-b border-[#F3E8D2] px-6 py-5 flex items-center justify-center">
            <BestCashLogo variant="dark" showSubtitle={false} size="md" />
          </div>

          <div className="p-6 sm:p-8">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-extrabold text-[#111827]">
                {t(locale, "loginTitle")}
              </h2>
              <p className="text-sm text-[#6B7280] mt-1">
                Connectez-vous avec les identifiants fournis par votre gestionnaire BestCash
              </p>
            </div>

            {/* 6-Flag Language Bar (from Mockup 4) */}
            <div className="flex justify-center mb-6">
              <LanguageSelector codes={["fr", "de", "es", "en", "nl", "pt"]} variant="flags" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1.5"
                >
                  Nom d&apos;utilisateur / I.D. client
                </label>
                <div className="relative">
                  <User
                    className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-identifier"
                    name="username"
                    type="text"
                    required
                    autoComplete="username"
                    spellCheck={false}
                    autoCapitalize="none"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Nom d'utilisateur / I.D. client"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 py-3 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#111827] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1.5"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock
                    className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mot de passe"
                    className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 py-3 text-sm text-[#111827] placeholder:text-slate-400 focus:border-[#111827] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#111827] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-orange-cta text-white font-extrabold text-sm tracking-wide uppercase py-3.5 rounded-xl shadow-md shadow-[#F58220]/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                <CreditCard className="w-4.5 h-4.5" />
                {submitting ? "Connexion..." : t(locale, "manageCard")}
              </button>
            </form>

            <div className="mt-5 flex flex-col items-center gap-2.5 text-sm">
              <Link
                href="/support"
                className="font-bold text-[#F58220] hover:text-[#E06D0B] text-xs inline-flex items-center gap-1"
              >
                {t(locale, "orderCard")}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setForgotSent(true);
                  notify("Un lien de réinitialisation sécurisé a été envoyé à votre adresse e-mail.", "info");
                }}
                className="text-xs font-semibold text-[#6B7280] hover:text-[#111827] underline underline-offset-4 cursor-pointer"
              >
                {t(locale, "forgotPassword")}
              </button>
              {forgotSent && (
                <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 text-center">
                  Instructions envoyées par e-mail.
                </p>
              )}
            </div>

            {/* VISA Prepaid Reassurance Note (from Mockup 4) */}
            <div className="mt-6 pt-5 border-t border-slate-100 flex items-start gap-2.5 text-xs text-[#6B7280] leading-relaxed">
              <Info className="w-4 h-4 text-[#111827] shrink-0 mt-0.5" aria-hidden="true" />
              <p>{t(locale, "visaNote")}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
