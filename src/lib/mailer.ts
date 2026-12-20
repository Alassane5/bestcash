import nodemailer from "nodemailer";

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function createTransporter() {
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER!.trim(),
      pass: process.env.SMTP_PASS!.trim(),
    },
  });
}

function getFromAddress(): string {
  return (
    process.env.SMTP_FROM?.trim() ||
    `"BestCash Banque en Ligne" <${process.env.SMTP_USER!.trim()}>`
  );
}

function wrapBestCashEmail(innerHtml: string): string {
  return `
<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:0;background-color:#F8FAFC;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0F172A;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFEFB;border-radius:10px;overflow:hidden;border:1px solid #E2E8F0;">
            <tr>
              <td style="background:#0F172A;padding:24px 28px;text-align:center;">
                <span style="font-family:Georgia,serif;font-size:24px;font-weight:700;letter-spacing:2px;color:#FFFEFB;">
                  BEST<span style="color:#2563EB;">CASH</span>
                </span>
                <div style="font-size:9px;letter-spacing:3px;color:#93C5FD;margin-top:4px;font-weight:700;">
                  BANQUE EN LIGNE
                </div>
              </td>
            </tr>
            <tr>
              <td style="height:3px;background:#2563EB;"></td>
            </tr>
            <tr>
              <td style="padding:28px;">
                ${innerHtml}
              </td>
            </tr>
            <tr>
              <td style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:14px 28px;text-align:center;font-size:11px;color:#54645F;">
                BestCash Banque en Ligne · Chiffrement SSL/TLS 256 bits
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();
}

export interface TransferOtpEmailParams {
  to: string;
  fullName: string;
  code: string;
  beneficiary: string;
  amount: number;
}

export async function sendTransferOtpEmail(
  params: TransferOtpEmailParams
): Promise<{ delivered: boolean; mode: "smtp" | "dev" }> {
  const formattedAmount = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(params.amount);

  if (!isSmtpConfigured()) {
    console.info(
      `[BestCash SMTP - Mode local] OTP -> ${params.to} | Code: ${params.code} | ${params.beneficiary} (${formattedAmount})`
    );
    return { delivered: false, mode: "dev" };
  }

  const html = wrapBestCashEmail(`
    <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#0F172A;">Bonjour ${params.fullName},</p>
    <p style="margin:0 0 20px 0;font-size:14px;line-height:1.6;color:#54645F;">
      Utilisez le code de sécurité ci-dessous pour confirmer votre virement BestCash :
    </p>
    <div style="background:#0F172A;border:1px solid #2563EB;border-radius:10px;padding:18px;text-align:center;margin:0 0 20px 0;">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:2px;color:#93C5FD;font-weight:700;margin-bottom:6px;">
        Code de sécurité (valable 5 min)
      </div>
      <div style="font-family:monospace;font-size:32px;font-weight:800;letter-spacing:10px;color:#FFFEFB;">
        ${params.code}
      </div>
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F9F6EF;border:1px solid #E2E8F0;border-radius:8px;padding:12px 14px;font-size:13px;margin-bottom:18px;">
      <tr>
        <td style="color:#54645F;padding:4px 0;">Bénéficiaire</td>
        <td align="right" style="font-weight:700;color:#0F172A;padding:4px 0;">${params.beneficiary}</td>
      </tr>
      <tr>
        <td style="color:#54645F;padding:4px 0;">Montant</td>
        <td align="right" style="font-weight:800;color:#B84A14;font-family:monospace;padding:4px 0;">${formattedAmount}</td>
      </tr>
    </table>
    <p style="margin:0;font-size:12px;line-height:1.5;color:#54645F;">
      Ne communiquez jamais ce code. En cas de doute, contactez immédiatement l'opposition au +33 1 86 47 99 99.
    </p>
  `);

  const transporter = createTransporter();
  await transporter.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: `BestCash — Votre code de sécurité : ${params.code}`,
    text: `Bonjour ${params.fullName},\nVotre code de sécurité BestCash : ${params.code} (valable 5 min).\nBénéficiaire : ${params.beneficiary} (${formattedAmount}).`,
    html,
  });

  return { delivered: true, mode: "smtp" };
}

export async function sendWelcomeAccountEmail(params: {
  to: string;
  fullName: string;
  username: string;
  accountNumber: string;
  iban: string;
}) {
  if (!isSmtpConfigured()) {
    console.info(
      `[BestCash SMTP - Mode local] Bienvenue -> ${params.to} | @${params.username} | ${params.accountNumber}`
    );
    return;
  }

  const html = wrapBestCashEmail(`
    <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#0F172A;">Bienvenue chez BestCash, ${params.fullName}</p>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#54645F;">
      Votre compte bancaire privé et votre carte prépayée VISA BestCash ont été activés par votre gestionnaire.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F9F6EF;border:1px solid #E2E8F0;border-radius:8px;padding:12px 14px;font-size:13px;margin-bottom:18px;">
      <tr><td style="color:#54645F;padding:4px 0;">Identifiant</td><td align="right" style="font-weight:700;font-family:monospace;color:#0F172A;">${params.username}</td></tr>
      <tr><td style="color:#54645F;padding:4px 0;">Numéro de compte</td><td align="right" style="font-weight:700;font-family:monospace;color:#0F172A;">${params.accountNumber}</td></tr>
      <tr><td style="color:#54645F;padding:4px 0;">IBAN</td><td align="right" style="font-weight:700;font-family:monospace;color:#0F172A;">${params.iban}</td></tr>
    </table>
    <p style="margin:0;font-size:12px;color:#54645F;">
      Connectez-vous sur votre espace client avec le mot de passe initial communiqué par votre conseiller.
    </p>
  `);

  const transporter = createTransporter();
  await transporter.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: "BestCash — Ouverture de votre compte privé",
    text: `Bienvenue ${params.fullName}.\nIdentifiant : ${params.username}\nCompte : ${params.accountNumber}\nIBAN : ${params.iban}`,
    html,
  });
}

export async function sendTransferDecisionEmail(params: {
  to: string;
  fullName: string;
  counterparty: string;
  amount: number;
  reference: string;
  decision: "approved" | "rejected";
  reason?: string | null;
}) {
  const formattedAmount = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(Math.abs(params.amount));

  if (!isSmtpConfigured()) {
    console.info(
      `[BestCash SMTP - Mode local] Décision ${params.decision} -> ${params.to} | ${params.counterparty} (${formattedAmount})`
    );
    return;
  }

  const approved = params.decision === "approved";
  const html = wrapBestCashEmail(`
    <p style="margin:0 0 12px 0;font-size:15px;font-weight:700;color:#0F172A;">Bonjour ${params.fullName},</p>
    <p style="margin:0 0 18px 0;font-size:14px;line-height:1.6;color:#54645F;">
      Votre opération <strong>${params.reference}</strong> (${params.counterparty} — ${formattedAmount}) a été
      <strong style="color:${approved ? "#15803D" : "#B91C1C"};">${approved ? "validée et exécutée" : "rejetée"}</strong>.
    </p>
    ${
      !approved && params.reason
        ? `<div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:12px 14px;font-size:13px;color:#991B1B;margin-bottom:16px;"><strong>Motif :</strong> ${params.reason}</div>`
        : ""
    }
    <p style="margin:0;font-size:12px;color:#54645F;">
      Consultez le détail complet dans votre espace client BestCash.
    </p>
  `);

  const transporter = createTransporter();
  await transporter.sendMail({
    from: getFromAddress(),
    to: params.to,
    subject: approved
      ? `BestCash — Opération validée (${params.reference})`
      : `BestCash — Opération rejetée (${params.reference})`,
    text: `Bonjour ${params.fullName},\nVotre opération ${params.reference} (${params.counterparty}, ${formattedAmount}) a été ${
      approved ? "validée" : `rejetée${params.reason ? ` (${params.reason})` : ""}`
    }.`,
    html,
  });
}
