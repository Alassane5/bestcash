import { NextResponse } from "next/server";
import { getDb, newId } from "@/lib/db";
import { getSession, hashSecret, generateAccountNumber, formatFrenchDateTime } from "@/lib/auth";
import { sendWelcomeAccountEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès réservé à l'administrateur." }, { status: 403 });
    }
    const body = (await req.json()) as {
      fullName?: string;
      username?: string;
      email?: string;
      password?: string;
      phone?: string;
      nationality?: string;
      birthDate?: string;
      currency?: string;
    };

    const fullName = body.fullName?.trim();
    const username = body.username?.trim();
    const email = body.email?.trim().toLowerCase();
    const password = body.password || "BestCash2025!";

    if (!fullName || !username || !email) {
      return NextResponse.json(
        { error: "Nom complet, nom d'utilisateur et e-mail sont obligatoires." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const existsRes = await db.execute({
      sql: "SELECT id FROM accounts WHERE lower(username) = lower(?) OR lower(email) = lower(?)",
      args: [username, email],
    });

    if (existsRes.rows.length > 0) {
      return NextResponse.json(
        { error: "Un compte existe déjà avec cet identifiant ou cette adresse e-mail." },
        { status: 409 }
      );
    }

    const id = newId("acc");
    const accountNumber = generateAccountNumber();
    const tail = accountNumber.replace(/\s+/g, "").slice(-8);
    const iban = `FR76 3000 4008 9300 ${tail.slice(0, 4)} ${tail.slice(4)} ${Math.floor(
      100 + Math.random() * 899
    )}`;
    const cardLast4 = accountNumber.slice(-4);
    const cardCvv = String(Math.floor(100 + Math.random() * 899));
    const phone = body.phone?.trim() || "+33 6 00 00 00 00";
    const nationality = body.nationality?.trim() || "France";
    const birthDate = body.birthDate || "1990-01-01";
    const currency = body.currency?.trim().toUpperCase() || "EUR";
    const nowIso = new Date().toISOString();
    const nowLabel = formatFrenchDateTime();

    await db.batch(
      [
        {
          sql: `
            INSERT INTO accounts (
              id, role, fullName, username, email, passwordHash, pinHash, phone, nationality, birthDate,
              accountNumber, iban, bic, cardLast4, cardExpiry, cardCvv, balance, currency, status,
              cardFrozen, contactless, international, createdAt
            ) VALUES (?, 'CLIENT', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'BSCHFRPPXXX', ?, '12/29', ?, 0, ?, 'active', 0, 1, 1, ?)
          `,
          args: [
            id,
            fullName.toUpperCase(),
            username,
            email,
            hashSecret(password),
            hashSecret("1234"),
            phone,
            nationality,
            birthDate,
            accountNumber,
            iban,
            cardLast4,
            cardCvv,
            currency,
            nowIso,
          ],
        },
        {
          sql: `
            INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
            VALUES (?, ?, 'Admin Principal', 'Création de compte', ?, 'success', ?)
          `,
          args: [
            newId("aud"),
            nowLabel,
            `${fullName.toUpperCase()} (@${username}) — ${accountNumber}`,
            nowIso,
          ],
        },
        {
          sql: `
            INSERT INTO notifications (id, accountId, title, body, timeLabel, read, tone, createdAt)
            VALUES (?, ?, 'Nouveau compte client créé', ?, 'À l''instant', 0, 'success', ?)
          `,
          args: [newId("notif"), id, `${fullName.toUpperCase()} (${accountNumber})`, nowIso],
        },
      ],
      "write"
    );

    // Fire welcome email (non-blocking)
    sendWelcomeAccountEmail({
      to: email,
      fullName: fullName.toUpperCase(),
      username,
      accountNumber,
      iban,
    }).catch((err) => console.error("Welcome email error:", err));

    return NextResponse.json(
      {
        account: {
          id,
          role: "CLIENT",
          fullName: fullName.toUpperCase(),
          username,
          email,
          phone,
          nationality,
          birthDate,
          accountNumber,
          iban,
          bic: "BSCHFRPPXXX",
          cardLast4,
          cardExpiry: "12/29",
          cardCvv,
          balance: 0,
          currency,
          status: "active",
          cardFrozen: false,
          contactless: true,
          international: true,
          createdAt: nowIso.slice(0, 10),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/accounts error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création du compte." },
      { status: 500 }
    );
  }
}
