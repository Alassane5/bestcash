"use client";

import React, { useState } from "react";
import { ShieldCheck, User, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { BestCashLogo } from "@/components/Logo";
import { useBestCash } from "@/lib/store";

export default function AdminLoginPage() {
  const { login, notify } = useBestCash();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password.trim()) {
      notify("Veuillez renseigner votre identifiant et votre mot de passe administrateur.", "error");
      return;
    }
    setSubmitting(true);
    const result = await login(identifier.trim(), password, "ADMIN");
    setSubmitting(false);
    if (result.ok) {
      window.location.assign("/admin");
    }
  };

  return (
    <div className="min-h-screen bg-[#111827] flex flex-col justify-center items-center p-4 sm:p-8">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BestCashLogo variant="light" size="lg" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F59E0B]">
            <ShieldCheck className="w-3.5 h-3.5" />
            Espace Administration
          </span>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl border border-[#E5E7EB] overflow-hidden">
          <div className="px-6 py-5 border-b border-[#E5E7EB] bg-[#F9FAFB]">
            <h1 className="text-xl font-extrabold text-[#111827]">
              Connexion Administrateur
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Accès restreint au back-office de gestion BestCash.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label
                htmlFor="admin-identifier"
                className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1.5"
              >
                Identifiant administrateur
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-[#111827] focus:border-[#F58220] transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#111827] mb-1.5"
              >
                Mot de passe
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-[#111827] focus:border-[#F58220] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#111827] p-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-orange-cta text-white font-extrabold text-sm tracking-wide uppercase py-3 rounded-xl shadow-md shadow-[#F58220]/25 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Vérification..." : "Accéder au back-office"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-gray-400">
          BestCash Administration · Session chiffrée SSL/TLS 256-bit
        </p>
      </div>
    </div>
  );
}
