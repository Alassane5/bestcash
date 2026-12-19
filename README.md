# BestCash — Plateforme Bancaire & Cartes Prépayées VISA

Application web full-stack responsive (desktop & mobile) de gestion bancaire privée et de cartes prépayées **VISA BestCash**, construite avec **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** et **Turso / libSQL** (avec fallback SQLite local en développement).

---

## Fonctionnalités

### Espace Client
- **Tableau de bord patrimonial** (`/`) : solde actuel, carte virtuelle **VISA BestCash 3D** (recto/verso interactif, affichage/masquage du numéro complet et du CVV), graphique d'évolution du solde par période (`7j`, `30j`, `90j`, `12m`), recherche et filtres avancés sur les opérations.
- **Documents officiels PDF & RIB** : copie IBAN en un clic, modale RIB complète, **téléchargement de RIB PDF** et **reçu d'opération PDF** depuis le détail de chaque transaction.
- **Virements sécurisés** (`/transfer`) : distinction **Solde comptable / En attente / Solde disponible**, sélection optionnelle d'un compte destinataire BestCash ou d'un bénéficiaire enregistré, et **confirmation par code OTP 6 chiffres envoyé par e-mail**.
- **Historique des virements** (`/transfers`) : vue dédiée filtrable (entrants, sortants, carte, statuts), tiroir de détail latéral et **export CSV**.
- **Gestion du compte & de la carte** (`/account`) : gel temporaire de carte, paiement sans contact, paiements internationaux, changement de mot de passe, changement de code PIN et désactivation/réactivation du compte.
- **Mode discret & Notifications** : masquage des montants en un clic, centre de notifications temps réel et sélecteur multi-langue (FR, EN, DE, ES, NL, PT).
- **Support client** (`/support`) : coordonnées conseiller, numéro d'opposition 24/7, messagerie sécurisée et suivi des réponses de l'administrateur.

### Espace Admin / Back-office
- **Tableau de bord exécutif** (`/admin`) : synthèse des encours gérés, comptes actifs/suspendus, validations en attente, volume validé, pilotage direct du solde (**Créditer / Débiter** avec motif), file de validation (**Valider / Rejeter** avec motif transmis au client) et **journal d'audit** horodaté.
- **Liste des utilisateurs** (`/admin/users`) : annuaire complet responsive, recherche, filtres par statut, copie IBAN, **édition de fiche client & réinitialisation de mot de passe**, suspension/réactivation.
- **Création de comptes clients** (`/admin/create-account`) : ouverture réservée exclusivement à l'administrateur (formulaire accessible WCAG 2.1 AA avec génération automatique de numéro de compte, IBAN et carte VISA + e-mail de bienvenue).
- **Historique global des virements** (`/admin/transfers`) : registre de toutes les opérations de tous les clients, filtres multi-critères, validation/rejet direct et **export CSV**.
- **Messagerie Support Admin** (`/admin/support`) : lecture et réponse directe aux messages clients avec notification automatique.

### Sécurité & Architecture
- **Authentification & Middleware** (`src/middleware.ts`) : mots de passe et codes PIN hachés avec `crypto.scryptSync`, cookies HTTP-only signés HMAC-SHA256, séparation stricte des rôles `ADMIN` / `CLIENT` et isolation des données côté API.
- **Base de données Turso / libSQL** (`src/lib/db.ts`) : compatible Vercel via Turso (`TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`), avec fallback automatique vers un fichier SQLite local (`data/bestcash.db`) en développement, création du schéma et seed initial automatiques.
- **SMTP Universel** (`src/lib/mailer.ts`) : envoi réel par **Gmail** ou **Brevo** (OTP virement, bienvenue création de compte, décision validation/rejet) avec bascule automatique en mode aperçu local si `.env` n'est pas encore configuré.

---

## Stack Technique

- **Framework** : Next.js 16 (App Router) + React 19 + TypeScript
- **Styles & Icônes** : Tailwind CSS v4 + Lucide React
- **Graphiques** : Recharts
- **Base de données** : Turso / libSQL (`@libsql/client`) + SQLite local en développement
- **E-mails** : Nodemailer (SMTP universel Gmail / Brevo)

---

## Installation & Démarrage rapide

### Prérequis
- **Node.js 20.x** ou supérieur

### 1. Cloner le dépôt et installer les dépendances
```bash
git clone https://github.com/Alassane5/bestcash.git
cd bestcash
npm install
```

### 2. Configurer les variables d'environnement
```bash
cp .env.example .env
```
Modifiez `.env` pour définir `AUTH_SECRET` et (optionnellement) vos identifiants SMTP :

```env
AUTH_SECRET="votre-secret-aleatoire-long"

# Base de données Turso (requis sur Vercel, optionnel en local)
TURSO_DATABASE_URL="libsql://votre-base-votre-org.turso.io"
TURSO_AUTH_TOKEN="votre-token-turso"

# Option 1 : Gmail (Mot de passe d'application 16 caractères)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="465"
SMTP_SECURE="true"
SMTP_USER="votre.adresse@gmail.com"
SMTP_PASS="xxxx xxxx xxxx xxxx"
SMTP_FROM="BestCash Banque <votre.adresse@gmail.com>"

# Option 2 : Brevo (300 e-mails/jour gratuits)
# SMTP_HOST="smtp-relay.brevo.com"
# SMTP_PORT="587"
# SMTP_SECURE="false"
# SMTP_USER="identifiant@smtp-brevo.com"
# SMTP_PASS="xsmtpsib-xxxxxxxxxxxxxxxx"
# SMTP_FROM="BestCash Banque <votre.adresse@domaine.com>"
```

### 3. Lancer l'application
```bash
npm run dev
```
Ouvrez **http://localhost:3000** — la base SQLite `data/bestcash.db` est initialisée et peuplée automatiquement au premier chargement.

---

## Identifiants de démonstration

| Rôle | Identifiant | Mot de passe | Code PIN |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `Admin2025!` | — |
| **Client 1** (Mikell James Anderson) | `mikell.anderson` | `BestCash2025!` | `1234` |
| **Client 2** (Marie Dupont) | `MarieDupont75` | `BestCash2025!` | `4321` |

---

## Structure du projet

```text
src/
├── middleware.ts                 # Protection des routes & rôles ADMIN / CLIENT
├── lib/
│   ├── db.ts                     # Client Turso / libSQL (schéma, seed auto, fallback local)
│   ├── auth.ts                   # Hachage scrypt & cookies de session HMAC-SHA256
│   ├── mailer.ts                 # Envoi SMTP (OTP, bienvenue, décision virement)
│   ├── pdf.ts                    # Génération RIB PDF & Reçu de virement PDF
│   ├── i18n.ts                   # Traductions (FR, EN, DE, ES, NL, PT)
│   └── store.tsx                 # Contexte applicatif connecté aux API Routes
├── components/
│   ├── AppShell.tsx              # Layout responsive (sidebar desktop + bottom bar mobile)
│   ├── VirtualVisaCard.tsx       # Carte VISA 3D recto/verso + modale RIB
│   ├── TransactionDetailDrawer.tsx
│   ├── BalanceChart.tsx
│   ├── LanguageSelector.tsx
│   └── Logo.tsx
└── app/
    ├── page.tsx                  # Tableau de bord client
    ├── login/page.tsx            # Connexion client & admin
    ├── transfer/page.tsx         # Nouveau virement + OTP e-mail
    ├── transfers/page.tsx        # Historique des virements client
    ├── account/page.tsx          # Gestion carte, mot de passe, PIN, statut
    ├── support/page.tsx          # Messagerie support client
    ├── admin/
    │   ├── page.tsx              # Tableau de bord admin
    │   ├── users/page.tsx        # Liste, édition & reset mot de passe clients
    │   ├── create-account/page.tsx
    │   ├── transfers/page.tsx    # Historique global des virements + export CSV
    │   └── support/page.tsx      # Boîte de réception support admin
    └── api/                      # 11 API Routes REST sécurisées
```

---

## Commandes utiles

```bash
npm run dev       # Serveur de développement (http://localhost:3000)
npm run build     # Build de production Next.js
npm run start     # Lancer le serveur de production
npx tsc --noEmit  # Vérification TypeScript
```
