import { createClient, type Client, type InStatement } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "bestcash.db");

function hashSecretLocal(raw: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(raw, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export interface DbAccount {
  id: string;
  role: string;
  fullName: string;
  username: string;
  email: string;
  passwordHash: string;
  pinHash: string;
  phone: string;
  nationality: string;
  birthDate: string;
  accountNumber: string;
  iban: string;
  bic: string;
  cardLast4: string;
  cardExpiry: string;
  cardCvv: string;
  balance: number;
  currency: string;
  status: string;
  cardFrozen: number;
  contactless: number;
  international: number;
  createdAt: string;
}

export interface DbTransaction {
  id: string;
  accountId: string;
  type: string;
  label: string;
  counterparty: string;
  counterpartyIban: string | null;
  category: string | null;
  rejectionReason: string | null;
  dateLabel: string;
  amount: number;
  status: string;
  reference: string;
  createdAt: string;
}

export interface DbBeneficiary {
  id: string;
  accountId: string;
  name: string;
  iban: string;
  bank: string;
  createdAt: string;
}

export interface DbNotification {
  id: string;
  accountId: string | null;
  title: string;
  body: string;
  timeLabel: string;
  read: number;
  tone: string;
  createdAt: string;
}

export interface DbAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  details: string;
  severity: string;
  createdAt: string;
}

export interface DbSupportMessage {
  id: string;
  accountId: string;
  subject: string;
  message: string;
  reply: string | null;
  status: string;
  repliedAt: string | null;
  createdAt: string;
}

export interface DbOtpCode {
  id: string;
  accountId: string;
  fullName: string | null;
  accountNumber: string | null;
  code: string;
  beneficiary: string | null;
  amount: number | null;
  expiresAt: number;
  used: number;
  createdAt: string;
}

const globalForDb = globalThis as unknown as {
  bestcashDb?: Client;
  bestcashDbReady?: Promise<Client>;
};

function createLibsqlClient(): Client {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl) {
    return createClient({
      url: tursoUrl,
      authToken: tursoToken || undefined,
    });
  }

  if (process.env.VERCEL) {
    throw new Error(
      "TURSO_DATABASE_URL est requis sur Vercel. Configurez TURSO_DATABASE_URL et TURSO_AUTH_TOKEN dans les variables d'environnement Vercel."
    );
  }

  // Local development fallback: local SQLite file via libSQL
  fs.mkdirSync(DATA_DIR, { recursive: true });
  return createClient({
    url: `file:${DB_PATH}`,
  });
}

async function initSchema(db: Client): Promise<void> {
  await db.executeMultiple(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL DEFAULT 'CLIENT',
      fullName TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      passwordHash TEXT NOT NULL,
      pinHash TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '+33 6 00 00 00 00',
      nationality TEXT NOT NULL DEFAULT 'France',
      birthDate TEXT NOT NULL DEFAULT '1990-01-01',
      accountNumber TEXT NOT NULL UNIQUE,
      iban TEXT NOT NULL UNIQUE,
      bic TEXT NOT NULL DEFAULT 'BSCHFRPPXXX',
      cardLast4 TEXT NOT NULL,
      cardExpiry TEXT NOT NULL DEFAULT '12/29',
      cardCvv TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'EUR',
      status TEXT NOT NULL DEFAULT 'active',
      cardFrozen INTEGER NOT NULL DEFAULT 0,
      contactless INTEGER NOT NULL DEFAULT 1,
      international INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      accountId TEXT NOT NULL,
      type TEXT NOT NULL,
      label TEXT NOT NULL,
      counterparty TEXT NOT NULL,
      counterpartyIban TEXT,
      category TEXT,
      rejectionReason TEXT,
      dateLabel TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      reference TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS beneficiaries (
      id TEXT PRIMARY KEY,
      accountId TEXT NOT NULL,
      name TEXT NOT NULL,
      iban TEXT NOT NULL,
      bank TEXT NOT NULL DEFAULT 'Banque SEPA',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      accountId TEXT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      timeLabel TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      tone TEXT NOT NULL DEFAULT 'gold',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT 'Admin Principal',
      action TEXT NOT NULL,
      details TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS support_messages (
      id TEXT PRIMARY KEY,
      accountId TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      reply TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      repliedAt TEXT,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id TEXT PRIMARY KEY,
      accountId TEXT NOT NULL,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      beneficiary TEXT,
      amount REAL,
      expiresAt INTEGER NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY (accountId) REFERENCES accounts(id) ON DELETE CASCADE
    );
  `);

  // Safe migration for existing databases created before reply/status columns
  const colsResult = await db.execute("PRAGMA table_info(support_messages)");
  const colNames = new Set(colsResult.rows.map((c) => String(c.name)));
  if (!colNames.has("reply")) {
    await db.execute("ALTER TABLE support_messages ADD COLUMN reply TEXT");
  }
  if (!colNames.has("status")) {
    await db.execute("ALTER TABLE support_messages ADD COLUMN status TEXT NOT NULL DEFAULT 'open'");
  }
  if (!colNames.has("repliedAt")) {
    await db.execute("ALTER TABLE support_messages ADD COLUMN repliedAt TEXT");
  }

  // Safe migration for existing accounts tables
  const accColsResult = await db.execute("PRAGMA table_info(accounts)");
  const accColNames = new Set(accColsResult.rows.map((c) => String(c.name)));
  if (!accColNames.has("currency")) {
    await db.execute("ALTER TABLE accounts ADD COLUMN currency TEXT NOT NULL DEFAULT 'EUR'");
  }

  // Safe migration for existing otp_codes tables
  const otpColsResult = await db.execute("PRAGMA table_info(otp_codes)");
  const otpColNames = new Set(otpColsResult.rows.map((c) => String(c.name)));
  if (!otpColNames.has("beneficiary")) {
    await db.execute("ALTER TABLE otp_codes ADD COLUMN beneficiary TEXT");
  }
  if (!otpColNames.has("amount")) {
    await db.execute("ALTER TABLE otp_codes ADD COLUMN amount REAL");
  }
}

async function seedIfEmpty(db: Client): Promise<void> {
  const countRes = await db.execute("SELECT COUNT(*) as cnt FROM accounts");
  const cnt = Number(countRes.rows[0]?.cnt ?? 0);
  if (cnt > 0) return;

  const insertAccountSql = `
    INSERT OR IGNORE INTO accounts (
      id, role, fullName, username, email, passwordHash, pinHash, phone, nationality, birthDate,
      accountNumber, iban, bic, cardLast4, cardExpiry, cardCvv, balance, status,
      cardFrozen, contactless, international, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const insertTxSql = `
    INSERT OR IGNORE INTO transactions (
      id, accountId, type, label, counterparty, counterpartyIban, category, rejectionReason,
      dateLabel, amount, status, reference, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const insertBenSql = `
    INSERT OR IGNORE INTO beneficiaries (id, accountId, name, iban, bank, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  const insertNotifSql = `
    INSERT OR IGNORE INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const insertAuditSql = `
    INSERT OR IGNORE INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  const statements: InStatement[] = [
    {
      sql: insertAccountSql,
      args: [
        "admin-1", "ADMIN", "ADMINISTRATEUR BESTCASH", "admin", "admin@bestcash.com",
        hashSecretLocal("Admin2025!"), hashSecretLocal("0000"), "+33 1 86 47 22 00", "France", "1982-01-15",
        "4577 9300 0000 0001", "FR76 3000 4008 9300 0000 0001 001", "BSCHFRPPXXX", "0001", "12/29", "901",
        0, "active", 0, 1, 1, "2023-01-01T09:00:00.000Z",
      ],
    },
    {
      sql: insertAccountSql,
      args: [
        "acc-1", "CLIENT", "MIKELL JAMES ANDERSON", "mikell.anderson", "mikell.anderson@bestcash.com",
        hashSecretLocal("BestCash2025!"), hashSecretLocal("1234"), "+33 6 12 34 56 78", "France", "1986-04-14",
        "4577 9300 3339 4829", "FR76 3000 4008 9300 3339 4829 142", "BSCHFRPPXXX", "4829", "09/29", "742",
        209000.0, "active", 0, 1, 1, "2023-02-10T10:00:00.000Z",
      ],
    },
    {
      sql: insertAccountSql,
      args: [
        "acc-2", "CLIENT", "MARIE DUPONT", "MarieDupont75", "marie.dupont@email.com",
        hashSecretLocal("BestCash2025!"), hashSecretLocal("4321"), "+33 6 48 92 10 34", "France", "1991-09-22",
        "4577 9300 8821 1042", "FR76 3000 4008 9300 8821 1042 819", "BSCHFRPPXXX", "1042", "11/29", "389",
        350000.0, "active", 0, 1, 1, "2024-06-18T14:12:00.000Z",
      ],
    },
    {
      sql: insertTxSql,
      args: ["tx-1", "acc-1", "outgoing_transfer", "Virement sortant", "SOCIÉTÉ DUPONT SARL", "FR76 3000 6000 0112 3456 7890 189", "Fournisseur & Prestations", null, "20/05/2025 - 09:15", -5000.0, "pending", "VIR-2025-8841", "2025-05-20T09:15:00.000Z"],
    },
    {
      sql: insertTxSql,
      args: ["tx-2", "acc-1", "incoming_transfer", "Virement entrant", "CLIENT INTERNATIONAL", "DE89 3704 0044 0532 0130 00", "Encaissement client", null, "20/05/2025 - 08:47", 12500.0, "pending", "VIR-2025-8839", "2025-05-20T08:47:00.000Z"],
    },
    {
      sql: insertTxSql,
      args: ["tx-3", "acc-1", "card_payment", "Paiement par carte", "ONLINE SOLUTIONS", null, "Services numériques", null, "19/05/2025 - 16:32", -850.0, "pending", "CB-4829-0921", "2025-05-19T16:32:00.000Z"],
    },
    {
      sql: insertTxSql,
      args: ["tx-4", "acc-1", "incoming_transfer", "Virement entrant", "EUROTECH HOLDINGS SA", "LU28 0019 4006 4475 0000", "Dividendes & Trésorerie", null, "15/05/2025 - 11:20", 18400.0, "approved", "VIR-2025-8604", "2025-05-15T11:20:00.000Z"],
    },
    {
      sql: insertTxSql,
      args: ["tx-5", "acc-1", "card_payment", "Paiement par carte", "AIR FRANCE PARIS", null, "Déplacements professionnels", null, "11/05/2025 - 14:05", -1420.0, "approved", "CB-4829-0812", "2025-05-11T14:05:00.000Z"],
    },
    {
      sql: insertTxSql,
      args: ["tx-6", "acc-1", "outgoing_transfer", "Virement sortant", "CABINET LEXIS AVOCATS", "FR76 1020 7000 2604 0219 0123 456", "Honoraires juridiques", null, "06/05/2025 - 10:00", -3200.0, "approved", "VIR-2025-8410", "2025-05-06T10:00:00.000Z"],
    },
    {
      sql: insertTxSql,
      args: ["tx-7", "acc-2", "incoming_transfer", "Virement entrant", "NOTAIRE PARIS 8E", "FR76 4003 1000 0100 0012 3456 789", "Acte immobilier", null, "18/05/2025 - 15:10", 45000.0, "approved", "VIR-2025-8752", "2025-05-18T15:10:00.000Z"],
    },
    {
      sql: insertBenSql,
      args: ["ben-1", "acc-1", "SOCIÉTÉ DUPONT SARL", "FR76 3000 6000 0112 3456 7890 189", "BNP Paribas France", "2025-05-01T10:00:00.000Z"],
    },
    {
      sql: insertBenSql,
      args: ["ben-2", "acc-1", "CABINET LEXIS AVOCATS", "FR76 1020 7000 2604 0219 0123 456", "Banque Populaire", "2025-05-02T10:00:00.000Z"],
    },
    {
      sql: insertBenSql,
      args: ["ben-3", "acc-1", "EUROTECH HOLDINGS SA", "LU28 0019 4006 4475 0000", "Banque de Luxembourg", "2025-05-03T10:00:00.000Z"],
    },
    {
      sql: insertNotifSql,
      args: ["notif-1", "acc-1", "Virement entrant en attente", "CLIENT INTERNATIONAL (+12 500,00 €) est en cours de vérification.", "Il y a 18 min", 0, "gold", "2025-05-20T09:00:00.000Z"],
    },
    {
      sql: insertNotifSql,
      args: ["notif-2", "acc-1", "Paiement carte enregistré", "ONLINE SOLUTIONS (-850,00 €) via VISA •••• 4829.", "Hier à 16:32", 0, "alert", "2025-05-19T16:32:00.000Z"],
    },
    {
      sql: insertNotifSql,
      args: ["notif-3", "acc-1", "Virement crédité", "EUROTECH HOLDINGS SA (+18 400,00 €) a été validé sur votre compte.", "15 mai", 1, "success", "2025-05-15T11:25:00.000Z"],
    },
    {
      sql: insertAuditSql,
      args: ["aud-1", "20/05/2025 - 09:02", "Admin Principal", "Vérification KYC", "Compte MIKELL JAMES ANDERSON vérifié et maintenu actif.", "info", "2025-05-20T09:02:00.000Z"],
    },
    {
      sql: insertAuditSql,
      args: ["aud-2", "15/05/2025 - 11:25", "Admin Principal", "Validation virement", "EUROTECH HOLDINGS SA (+18 400,00 €) validé sur 4577 9300 3339 4829.", "success", "2025-05-15T11:25:00.000Z"],
    },
    {
      sql: insertAuditSql,
      args: ["aud-3", "18/06/2024 - 14:12", "Admin Principal", "Création de compte", "Ouverture du compte MARIE DUPONT (4577 9300 8821 1042).", "success", "2024-06-18T14:12:00.000Z"],
    },
  ];

  await db.batch(statements, "write");
}

export async function getDb(): Promise<Client> {
  if (!globalForDb.bestcashDbReady) {
    const client = globalForDb.bestcashDb ?? createLibsqlClient();
    globalForDb.bestcashDb = client;
    globalForDb.bestcashDbReady = (async () => {
      await initSchema(client);
      await seedIfEmpty(client);
      return client;
    })().catch((err) => {
      globalForDb.bestcashDbReady = undefined;
      throw err;
    });
  }
  return globalForDb.bestcashDbReady;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
}
