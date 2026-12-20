import { NextResponse } from "next/server";
import { getDb, type DbAccount } from "@/lib/db";
import { verifySecret, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      identifier?: string;
      password?: string;
      portal?: "CLIENT" | "ADMIN";
    };
    const identifier = body.identifier?.trim();
    const password = body.password;
    const portal = body.portal;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Identifiant et mot de passe requis." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const normalized = identifier.toLowerCase();
    const strippedNum = identifier.replace(/\s+/g, "");

    const res = await db.execute("SELECT * FROM accounts");
    const allAccounts = res.rows as unknown as DbAccount[];
    const account = allAccounts.find(
      (acc) =>
        acc.username.toLowerCase() === normalized ||
        acc.email.toLowerCase() === normalized ||
        acc.accountNumber.replace(/\s+/g, "") === strippedNum
    );

    if (!account || !verifySecret(password, account.passwordHash)) {
      return NextResponse.json(
        { error: "Identifiant ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    const accountRole = account.role === "ADMIN" ? "ADMIN" : "CLIENT";
    if (portal === "ADMIN" && accountRole !== "ADMIN") {
      return NextResponse.json(
        { error: "Accès réservé aux administrateurs BestCash." },
        { status: 403 }
      );
    }
    if (portal === "CLIENT" && accountRole === "ADMIN") {
      return NextResponse.json(
        { error: "Identifiant ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      accountId: account.id,
      role: accountRole,
      username: account.username,
    });

    return NextResponse.json({
      ok: true,
      account: {
        id: account.id,
        role: account.role,
        fullName: account.fullName,
        username: account.username,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json({ error: "Erreur d'authentification." }, { status: 500 });
  }
}
