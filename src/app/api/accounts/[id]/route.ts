import { NextResponse } from "next/server";
import { getDb, newId, type DbAccount } from "@/lib/db";
import { getSession, hashSecret, verifySecret, formatFrenchDateTime } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Session requise." }, { status: 401 });
    }

    const { id } = await context.params;
    const isAdmin = session.role === "ADMIN";
    if (!isAdmin && session.accountId !== id) {
      return NextResponse.json({ error: "Action non autorisée." }, { status: 403 });
    }

    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      nationality?: string;
      currency?: string;
      status?: "active" | "suspended";
      cardFrozen?: boolean;
      contactless?: boolean;
      international?: boolean;
      currentPassword?: string;
      newPassword?: string;
      resetPassword?: string;
      oldPin?: string;
      newPin?: string;
    };

    const db = await getDb();
    const existingRes = await db.execute({
      sql: "SELECT * FROM accounts WHERE id = ?",
      args: [id],
    });
    const existing = existingRes.rows[0] as unknown as DbAccount | undefined;

    if (!existing) {
      return NextResponse.json({ error: "Compte introuvable." }, { status: 404 });
    }

    const updates: string[] = [];
    const params: (string | number)[] = [];

    // Admin-only profile edits
    if (isAdmin) {
      if (body.fullName?.trim()) {
        updates.push("fullName = ?");
        params.push(body.fullName.trim().toUpperCase());
      }
      if (body.email?.trim()) {
        updates.push("email = ?");
        params.push(body.email.trim().toLowerCase());
      }
      if (body.phone?.trim()) {
        updates.push("phone = ?");
        params.push(body.phone.trim());
      }
      if (body.nationality?.trim()) {
        updates.push("nationality = ?");
        params.push(body.nationality.trim());
      }
      if (body.currency?.trim()) {
        updates.push("currency = ?");
        params.push(body.currency.trim().toUpperCase());
      }
      if (body.resetPassword) {
        if (body.resetPassword.length < 8) {
          return NextResponse.json(
            { error: "Le mot de passe réinitialisé doit contenir au moins 8 caractères." },
            { status: 400 }
          );
        }
        updates.push("passwordHash = ?");
        params.push(hashSecret(body.resetPassword));
      }
    }

    if (body.status === "active" || body.status === "suspended") {
      updates.push("status = ?");
      params.push(body.status);
    }
    if (typeof body.cardFrozen === "boolean") {
      updates.push("cardFrozen = ?");
      params.push(body.cardFrozen ? 1 : 0);
    }
    if (typeof body.contactless === "boolean") {
      updates.push("contactless = ?");
      params.push(body.contactless ? 1 : 0);
    }
    if (typeof body.international === "boolean") {
      updates.push("international = ?");
      params.push(body.international ? 1 : 0);
    }

    if (body.newPassword) {
      if (body.currentPassword && !verifySecret(body.currentPassword, existing.passwordHash)) {
        return NextResponse.json(
          { error: "Le mot de passe actuel est incorrect." },
          { status: 400 }
        );
      }
      if (body.newPassword.length < 8) {
        return NextResponse.json(
          { error: "Le nouveau mot de passe doit contenir au moins 8 caractères." },
          { status: 400 }
        );
      }
      updates.push("passwordHash = ?");
      params.push(hashSecret(body.newPassword));
    }

    if (body.newPin) {
      if (body.oldPin && !verifySecret(body.oldPin, existing.pinHash)) {
        return NextResponse.json({ error: "Le code PIN actuel est incorrect." }, { status: 400 });
      }
      if (!/^\d{4}$/.test(body.newPin)) {
        return NextResponse.json(
          { error: "Le nouveau code PIN doit contenir exactement 4 chiffres." },
          { status: 400 }
        );
      }
      updates.push("pinHash = ?");
      params.push(hashSecret(body.newPin));
    }

    if (updates.length > 0) {
      params.push(id);
      await db.execute({
        sql: `UPDATE accounts SET ${updates.join(", ")} WHERE id = ?`,
        args: params,
      });
    }

    if (isAdmin && (body.status || body.resetPassword || body.fullName || body.email)) {
      const actionLabel = body.resetPassword
        ? "Réinitialisation mot de passe"
        : body.status
        ? body.status === "suspended"
          ? "Suspension compte"
          : "Réactivation compte"
        : "Modification fiche client";

      await db.execute({
        sql: `
          INSERT INTO audit_logs (id, timestamp, actor, action, details, severity, createdAt)
          VALUES (?, ?, 'Admin Principal', ?, ?, ?, ?)
        `,
        args: [
          newId("aud"),
          formatFrenchDateTime(),
          actionLabel,
          `${existing.fullName} (${existing.accountNumber})`,
          body.status === "suspended" || body.resetPassword ? "warning" : "success",
          new Date().toISOString(),
        ],
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("PATCH /api/accounts/[id] error:", error);
    return NextResponse.json({ error: "Erreur lors de la mise à jour du compte." }, { status: 500 });
  }
}
