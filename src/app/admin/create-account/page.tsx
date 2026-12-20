"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Info,
  ArrowLeft,
  ArrowRight,
  Phone,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useBestCash } from "@/lib/store";
import { t, SUPPORTED_CURRENCIES } from "@/lib/i18n";

const COUNTRIES = [
  "France",
  "Belgique",
  "Suisse",
  "Luxembourg",
  "Allemagne",
  "Espagne",
  "Pays-Bas",
  "Portugal",
  "Royaume-Uni",
  "Canada",
];

export default function AdminCreateAccountPage() {
  const router = useRouter();
  const { locale, createAccount, setActiveAccountId } = useBestCash();

  const [form, setForm] = useState({
    lastName: "",
    firstName: "",
    username: "",
    birthDate: "",
    email: "",
    phone: "",
    nationality: "France",
    currency: "EUR",
    password: "",
    confirmPassword: "",
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const passwordValid = /^(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.password);

  const errors: Record<string, string> = {};
  if (!form.lastName.trim()) errors.lastName = "Veuillez saisir le nom du titulaire.";
  if (!form.firstName.trim()) errors.firstName = "Veuillez saisir le prénom du titulaire.";
  if (form.username.trim().length < 3)
    errors.username = "Le nom d'utilisateur doit contenir au moins 3 caractères.";
  if (!form.birthDate) errors.birthDate = "Veuillez indiquer la date de naissance.";
  if (!emailRegex.test(form.email.trim()))
    errors.email = "Veuillez saisir une adresse e-mail valide (ex: nom@domaine.com).";
  if (form.phone.replace(/\D/g, "").length < 8)
    errors.phone = "Veuillez saisir un numéro de téléphone valide.";
  if (!passwordValid)
    errors.password =
      "Le mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.";
  if (form.confirmPassword !== form.password || !form.confirmPassword)
    errors.confirmPassword = "Les mots de passe ne correspondent pas.";

  const showError = (field: string) => (touched[field] || submitted) && Boolean(errors[field]);
  const showValid = (field: string) =>
    (touched[field] || submitted) && !errors[field] && Boolean(form[field as keyof typeof form]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    const created = await createAccount({
      fullName: `${form.firstName.trim()} ${form.lastName.trim()}`,
      username: form.username.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim(),
      nationality: form.nationality,
      birthDate: form.birthDate,
      currency: form.currency,
    });
    if (created) {
      setActiveAccountId(created.id);
      router.push("/admin/users");
    }
  };

  return (
    <AppShell mode="admin">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              {t(locale, "createAccountTitle")}
            </h1>
            <p className="text-sm text-[#475569] mt-1">
              Créez un nouveau compte client et générez automatiquement son numéro de compte et sa carte VISA BestCash.
            </p>
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs text-[#475569] shrink-0">
            <Info className="w-3.5 h-3.5 text-[#0F172A]" aria-hidden="true" />
            {t(locale, "requiredNote")}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="card-fintech rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0F172A] text-[#93C5FD] text-xs font-extrabold">
              1
            </span>
            <h2 className="text-base font-extrabold text-[#0F172A]">
              Informations personnelles &amp; accès client
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="reg-lastname" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Nom <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-lastname"
                  name="family-name"
                  type="text"
                  required
                  autoComplete="family-name"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  onBlur={() => markTouched("lastName")}
                  aria-invalid={showError("lastName")}
                  aria-describedby={showError("lastName") ? "err-lastname" : undefined}
                  placeholder="Dupont"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm transition-colors ${
                    showError("lastName")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("lastName")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {showValid("lastName") && (
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                )}
              </div>
              {showError("lastName") && (
                <p id="err-lastname" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.lastName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-firstname" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Prénom <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-firstname"
                  name="given-name"
                  type="text"
                  required
                  autoComplete="given-name"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  onBlur={() => markTouched("firstName")}
                  aria-invalid={showError("firstName")}
                  aria-describedby={showError("firstName") ? "err-firstname" : undefined}
                  placeholder="Marie"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm transition-colors ${
                    showError("firstName")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("firstName")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {showValid("firstName") && (
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                )}
              </div>
              {showError("firstName") && (
                <p id="err-firstname" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.firstName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-username" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Nom d&apos;utilisateur <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-username"
                  name="username"
                  type="text"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  onBlur={() => markTouched("username")}
                  aria-invalid={showError("username")}
                  aria-describedby={showError("username") ? "err-username" : undefined}
                  placeholder="JeanDupont75"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm transition-colors ${
                    showError("username")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("username")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {showValid("username") && (
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                )}
              </div>
              {showError("username") && (
                <p id="err-username" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.username}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-bday" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Date de naissance <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <input
                id="reg-bday"
                name="bday"
                type="date"
                required
                autoComplete="bday"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                onBlur={() => markTouched("birthDate")}
                aria-invalid={showError("birthDate")}
                aria-describedby={showError("birthDate") ? "err-bday" : undefined}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                  showError("birthDate")
                    ? "border-red-500 bg-red-50/60"
                    : showValid("birthDate")
                    ? "border-emerald-600 bg-emerald-50/20"
                    : "border-slate-300 bg-white"
                }`}
              />
              {showError("birthDate") && (
                <p id="err-bday" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.birthDate}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Adresse e-mail <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  onBlur={() => markTouched("email")}
                  aria-invalid={showError("email")}
                  aria-describedby={showError("email") ? "err-email" : undefined}
                  placeholder="marie.dupont@email.com"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm transition-colors ${
                    showError("email")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("email")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                {showValid("email") && (
                  <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                )}
              </div>
              {showError("email") && (
                <p id="err-email" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Téléphone mobile <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-phone"
                  name="tel"
                  type="tel"
                  inputMode="tel"
                  required
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  onBlur={() => markTouched("phone")}
                  aria-invalid={showError("phone")}
                  aria-describedby={showError("phone") ? "err-phone" : undefined}
                  placeholder="06 12 34 56 78"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-10 text-sm transition-colors ${
                    showError("phone")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("phone")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                <Phone className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
              </div>
              {showError("phone") && (
                <p id="err-phone" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.phone}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="reg-nationality" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Nationalité <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <select
                id="reg-nationality"
                name="country"
                autoComplete="country-name"
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] cursor-pointer"
              >
                {COUNTRIES.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reg-currency" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Devise du compte <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <select
                id="reg-currency"
                name="currency"
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0F172A] cursor-pointer"
              >
                {SUPPORTED_CURRENCIES.map((cur) => (
                  <option key={cur.code} value={cur.code}>
                    {cur.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="reg-password" className="block text-sm font-bold text-[#0F172A] mb-1">
                Mot de passe initial <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <p id="pwd-hint" className="text-xs text-[#475569] mb-1.5">
                Minimum 8 caractères, une majuscule et un chiffre.
              </p>
              <div className="relative">
                <input
                  id="reg-password"
                  name="new-password"
                  type={showPwd ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  onBlur={() => markTouched("password")}
                  aria-invalid={showError("password")}
                  aria-describedby={showError("password") ? "pwd-hint err-password" : "pwd-hint"}
                  placeholder="••••••••••••"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-11 text-sm transition-colors ${
                    showError("password")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("password")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  aria-label={showPwd ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] p-1 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
              {showError("password") && (
                <p id="err-password" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.password}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="reg-confirm" className="block text-sm font-bold text-[#0F172A] mb-1.5">
                Confirmer le mot de passe <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <div className="relative">
                <input
                  id="reg-confirm"
                  name="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  onBlur={() => markTouched("confirmPassword")}
                  aria-invalid={showError("confirmPassword")}
                  aria-describedby={showError("confirmPassword") ? "err-confirm" : undefined}
                  placeholder="••••••••••••"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-11 text-sm transition-colors ${
                    showError("confirmPassword")
                      ? "border-red-500 bg-red-50/60"
                      : showValid("confirmPassword")
                      ? "border-emerald-600 bg-emerald-50/20"
                      : "border-slate-300 bg-white"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  aria-label={showConfirm ? "Masquer la confirmation" : "Afficher la confirmation"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0F172A] p-1 cursor-pointer"
                >
                  {showConfirm ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                </button>
              </div>
              {showError("confirmPassword") && (
                <p id="err-confirm" className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {errors.confirmPassword}
                </p>
              )}
            </div>
          </div>

          <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0F172A]/6 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#0F172A]" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#0F172A]">{t(locale, "sslTitle")}</p>
                <p className="text-xs text-[#475569]">{t(locale, "sslBody")}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-bold text-[#0F172A] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Retour Admin
              </Link>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-cta px-6 py-2.5 text-sm font-extrabold text-white shadow-md shadow-[#1D4ED8]/25 transition-all cursor-pointer"
              >
                Créer le compte client
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
