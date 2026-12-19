import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getDb, newId, type DbAccount } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sendTransferOtpEmail } from "@/lib/mailer";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Session requise." }, { status: 401 });
    }

    const body = (await req.json()) as {
      accountId?: string;
      beneficiary?: string;
      amount?: number;
    };

    const targetAccountId = session.role === "CLIENT" ? session.accountId : body.accountId;
    if (!targetAccountId) {
      return NextResponse.json({ error: "Compte requis." }, { status: 400 });
    }

    const db = await getDb();
    const accountRes = await db.execute({
      sql: "SELECT * FROM accounts WHERE id = ?",
      args: [targetAccountId],
    });
    const account = accountRes.rows[0] as unknown as DbAccount | undefined;

    if (!account) {
      return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
    const nowIso = new Date().toISOString();

    await db.batch(
      [
        {
          sql: "UPDATE otp_codes SET used = 1 WHERE accountId = ? AND used = 0",
          args: [account.id],
        },
        {
          sql: `
            INSERT INTO otp_codes (id, accountId, email, code, expiresAt, used, createdAt)
            VALUES (?, ?, ?, ?, ?, 0, ?)
          `,
          args: [newId("otp"), account.id, account.email, code, expiresAt, nowIso],
        },
      ],
      "write"
    );

    const dispatch = await sendTransferOtpEmail({
      to: account.email,
      fullName: account.fullName,
      code,
      beneficiary: body.beneficiary?.trim() || "Bénéficiaire",
      amount: Number(body.amount || 0),
    });

    return NextResponse.json({
      ok: true,
      email: account.email,
      deliveredVia: dispatch.mode,
      expiresInSeconds: 300,
      devCode: dispatch.mode === "dev" ? code : undefined,
    });
  } catch (error) {
    console.error("POST /api/transfers/otp error:", error);
    return NextResponse.json(
      { error: "Erreur lors de l'envoi SMTP. Vérifiez vos identifiants SMTP dans .env." },
      { status: 500 }
    );
  }
}
