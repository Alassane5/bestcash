export type Locale = "fr" | "en" | "de" | "es" | "nl" | "pt";

export const LOCALES: { code: Locale; label: string; short: string }[] = [
  { code: "fr", label: "Français (FR)", short: "FR" },
  { code: "en", label: "English (EN)", short: "EN" },
  { code: "de", label: "Deutsch (DE)", short: "DE" },
  { code: "es", label: "Español (ES)", short: "ES" },
  { code: "nl", label: "Nederlands (NL)", short: "NL" },
  { code: "pt", label: "Português (PT)", short: "PT" },
];

type TranslationDict = Record<string, string>;

const fr: TranslationDict = {
  brandSub: "BANQUE & FINANCE",
  skipToContent: "Aller au contenu principal",
  logout: "Déconnecter",
  accountNumber: "Numéro de compte",
  clientSpace: "Espace Client",
  adminSpace: "Espace Admin",
  accountServices: "Services aux titulaires du compte",
  navHome: "Accueil",
  navDashboard: "Tableau de bord",
  navActivity: "Activité",
  navTransfer: "Transfert d'argent",
  navManageAccount: "Gérer le compte",
  navCreateAccount: "Création de compte",
  navBalanceMgmt: "Gestion du solde",
  navValidation: "Validation de transactions",
  navSupport: "Nous joindre",
  navLogin: "Connexion",
  currentBalance: "Solde actuel",
  selectPeriod: "Sélectionner une période à visualiser",
  period7d: "7 derniers jours",
  period30d: "30 derniers jours",
  period90d: "90 derniers jours",
  period1y: "12 derniers mois",
  balanceHistory: "Historique du solde",
  recentTransactions: "Transactions récentes",
  pendingTransactions: "Transactions en attente",
  credit: "Créditer",
  debit: "Débiter",
  validate: "Valider",
  reject: "Rejeter",
  statusPending: "En attente",
  statusApproved: "Validée",
  statusRejected: "Rejetée",
  wcagTitle: "Accessibilité",
  wcagBody:
    "Ce site est conforme WCAG 2.1 Niveau AA. Les outils d'assistance sont pris en charge.",
  sslTitle: "Vos données sont protégées",
  sslBody:
    "BestCash utilise un chiffrement SSL/TLS 256 bits pour garantir la sécurité de vos informations.",
  createAccountTitle: "Création de compte",
  createAccountSub:
    "Créez votre compte BestCash en quelques étapes. C'est simple, rapide et sécurisé.",
  requiredNote: "Tous les champs marqués d'un * sont obligatoires.",
  loginTitle: "Connexion client",
  manageCard: "Se connecter",
  orderCard: "Besoin d'un accès ? Contacter un conseiller",
  forgotPassword: "Mot de passe oublié ?",
  visaNote:
    "Les cartes prépayées VISA BESTCASH vous offrent sécurité, flexibilité et utilisation mondiale. Gérez votre carte en toute simplicité.",
};

const en: TranslationDict = {
  brandSub: "BANKING & FINANCE",
  skipToContent: "Skip to main content",
  logout: "Sign Out",
  accountNumber: "Account Number",
  clientSpace: "Client Portal",
  adminSpace: "Admin Portal",
  accountServices: "Account Holder Services",
  navHome: "Home",
  navDashboard: "Dashboard",
  navActivity: "Activity",
  navTransfer: "Money Transfer",
  navManageAccount: "Manage Account",
  navCreateAccount: "Create Account",
  navBalanceMgmt: "Balance Management",
  navValidation: "Transaction Validation",
  navSupport: "Contact Us",
  navLogin: "Sign In",
  currentBalance: "Current Balance",
  selectPeriod: "Select a period to view",
  period7d: "Last 7 days",
  period30d: "Last 30 days",
  period90d: "Last 90 days",
  period1y: "Last 12 months",
  balanceHistory: "Balance History",
  recentTransactions: "Recent Transactions",
  pendingTransactions: "Pending Transactions",
  credit: "Credit",
  debit: "Debit",
  validate: "Approve",
  reject: "Reject",
  statusPending: "Pending",
  statusApproved: "Approved",
  statusRejected: "Rejected",
  wcagTitle: "Accessibility",
  wcagBody:
    "This site complies with WCAG 2.1 Level AA. Assistive technologies are fully supported.",
  sslTitle: "Your data is protected",
  sslBody:
    "BestCash uses 256-bit SSL/TLS encryption to guarantee the security of your information.",
  createAccountTitle: "Create Account",
  createAccountSub:
    "Create your BestCash account in a few steps. Simple, fast, and secure.",
  requiredNote: "All fields marked with * are required.",
  loginTitle: "Sign In & Account Access",
  manageCard: "Manage My Card",
  orderCard: "Order a Card",
  forgotPassword: "Forgot password?",
  visaNote:
    "VISA BESTCASH prepaid cards offer security, flexibility, and worldwide acceptance. Manage your card effortlessly.",
};

const de: TranslationDict = {
  ...en,
  brandSub: "BANKING & FINANZEN",
  skipToContent: "Zum Hauptinhalt springen",
  logout: "Abmelden",
  accountNumber: "Kontonummer",
  clientSpace: "Kundenbereich",
  adminSpace: "Admin-Bereich",
  navHome: "Startseite",
  navDashboard: "Übersicht",
  navTransfer: "Geldüberweisung",
  navManageAccount: "Konto verwalten",
  navCreateAccount: "Konto erstellen",
  navBalanceMgmt: "Kontostand verwalten",
  navValidation: "Transaktionsprüfung",
  navSupport: "Kontakt",
  currentBalance: "Aktueller Kontostand",
  period7d: "Letzte 7 Tage",
  period30d: "Letzte 30 Tage",
  period90d: "Letzte 90 Tage",
  period1y: "Letzte 12 Monate",
  balanceHistory: "Kontostandsverlauf",
  credit: "Gutschreiben",
  debit: "Belasten",
  validate: "Genehmigen",
  reject: "Ablehnen",
  createAccountTitle: "Konto erstellen",
};

const es: TranslationDict = {
  ...en,
  brandSub: "BANCA Y FINANZAS",
  skipToContent: "Ir al contenido principal",
  logout: "Cerrar sesión",
  accountNumber: "Número de cuenta",
  clientSpace: "Área Cliente",
  adminSpace: "Área Admin",
  navHome: "Inicio",
  navDashboard: "Panel",
  navTransfer: "Transferencia",
  navManageAccount: "Gestionar cuenta",
  navCreateAccount: "Crear cuenta",
  navBalanceMgmt: "Gestión de saldo",
  navValidation: "Validación",
  navSupport: "Contacto",
  currentBalance: "Saldo actual",
  period7d: "Últimos 7 días",
  period30d: "Últimos 30 días",
  period90d: "Últimos 90 días",
  period1y: "Últimos 12 meses",
  balanceHistory: "Historial de saldo",
  credit: "Abonar",
  debit: "Adeudar",
  validate: "Validar",
  reject: "Rechazar",
  createAccountTitle: "Crear cuenta",
};

const nl: TranslationDict = {
  ...en,
  brandSub: "BANKIEREN & FINANCIËN",
  logout: "Uitloggen",
  accountNumber: "Rekeningnummer",
  currentBalance: "Huidig saldo",
  navTransfer: "Geld overmaken",
  navManageAccount: "Account beheren",
  navSupport: "Contact",
};

const pt: TranslationDict = {
  ...en,
  brandSub: "BANCO E FINANÇAS",
  logout: "Sair",
  accountNumber: "Número da conta",
  currentBalance: "Saldo atual",
  navTransfer: "Transferência",
  navManageAccount: "Gerir conta",
  navSupport: "Contacto",
};

const DICTIONARIES: Record<Locale, TranslationDict> = {
  fr,
  en,
  de,
  es,
  nl,
  pt,
};

export function t(locale: Locale, key: string): string {
  return DICTIONARIES[locale]?.[key] ?? fr[key] ?? key;
}

export type CurrencyCode = "EUR" | "USD" | "GBP" | "CHF" | "CAD" | "XOF" | "XAF" | "MAD";

export const SUPPORTED_CURRENCIES: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: "EUR", label: "Euro (EUR €)", symbol: "€" },
  { code: "USD", label: "Dollar américain (USD $)", symbol: "$" },
  { code: "GBP", label: "Livre sterling (GBP £)", symbol: "£" },
  { code: "CHF", label: "Franc suisse (CHF)", symbol: "CHF" },
  { code: "CAD", label: "Dollar canadien (CAD $)", symbol: "$ CA" },
  { code: "XOF", label: "Franc CFA — UEMOA (XOF)", symbol: "FCFA" },
  { code: "XAF", label: "Franc CFA — CEMAC (XAF)", symbol: "FCFA" },
  { code: "MAD", label: "Dirham marocain (MAD)", symbol: "MAD" },
];

export function formatCurrency(
  amount: number,
  locale: Locale = "fr",
  currency: string = "EUR"
): string {
  const localeMap: Record<Locale, string> = {
    fr: "fr-FR",
    en: "en-IE",
    de: "de-DE",
    es: "es-ES",
    nl: "nl-NL",
    pt: "pt-PT",
  };
  const safeCurrency = currency?.trim().toUpperCase() || "EUR";
  const isZeroDecimal = safeCurrency === "XOF" || safeCurrency === "XAF";
  try {
    return new Intl.NumberFormat(localeMap[locale], {
      style: "currency",
      currency: safeCurrency,
      minimumFractionDigits: isZeroDecimal ? 0 : 2,
      maximumFractionDigits: isZeroDecimal ? 0 : 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString(localeMap[locale])} ${safeCurrency}`;
  }
}
