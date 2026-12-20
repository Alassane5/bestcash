import type { BankAccount, Transaction } from "./store";
import { formatCurrency, type Locale } from "./i18n";

function openPrintableDocument(title: string, bodyHtml: string) {
  const win = window.open("", "_blank", "width=840,height=920");
  if (!win) return false;
  win.document.open();
  win.document.write(`<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        padding: 36px;
        font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
        color: #0F172A;
        background: #FFFFFF;
      }
      .doc {
        max-width: 720px;
        margin: 0 auto;
        border: 1px solid #E2E8F0;
        border-radius: 10px;
        overflow: hidden;
      }
      .header {
        background: #0F172A;
        color: #FFFEFB;
        padding: 24px 28px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 4px solid #2563EB;
      }
      .brand {
        font-family: Georgia, serif;
        font-size: 24px;
        font-weight: 700;
        letter-spacing: 2px;
      }
      .brand span { color: #2563EB; }
      .brand-sub {
        font-size: 9px;
        letter-spacing: 3px;
        color: #93C5FD;
        margin-top: 3px;
      }
      .doc-type {
        text-align: right;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 1.5px;
        color: #BFDBFE;
        font-weight: 700;
      }
      .content { padding: 28px; }
      .grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        margin-top: 18px;
      }
      .box {
        background: #F9F6EF;
        border: 1px solid #E2E8F0;
        border-radius: 8px;
        padding: 12px 14px;
      }
      .label {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 1.2px;
        color: #54645F;
        font-weight: 700;
      }
      .val {
        margin-top: 4px;
        font-size: 14px;
        font-weight: 700;
        color: #0F172A;
        word-break: break-all;
      }
      .mono { font-family: Menlo, Consolas, monospace; }
      .footer {
        background: #F8FAFC;
        border-top: 1px solid #E2E8F0;
        padding: 14px 28px;
        font-size: 11px;
        color: #54645F;
        display: flex;
        justify-content: space-between;
      }
      @media print {
        body { padding: 0; }
        .doc { border: none; }
      }
    </style>
  </head>
  <body>
    ${bodyHtml}
    <script>
      window.onload = function () {
        setTimeout(function () { window.print(); }, 250);
      };
    </script>
  </body>
</html>`);
  win.document.close();
  return true;
}

export function downloadRibPdf(account: BankAccount): boolean {
  const dateStr = new Date().toLocaleDateString("fr-FR");
  return openPrintableDocument(
    `RIB BestCash - ${account.fullName}`,
    `
    <div class="doc">
      <div class="header">
        <div>
          <div class="brand">BEST<span>CASH</span></div>
          <div class="brand-sub">BANQUE EN LIGNE</div>
        </div>
        <div class="doc-type">Relevé d'Identité Bancaire<br/>RIB / IBAN</div>
      </div>
      <div class="content">
        <div class="box" style="margin-bottom:14px;">
          <div class="label">Titulaire du compte</div>
          <div class="val" style="font-size:17px;">${account.fullName}</div>
          <div style="font-size:12px;color:#54645F;margin-top:4px;">${account.email} · ${account.phone} · ${account.nationality}</div>
        </div>
        <div class="box" style="margin-bottom:14px;background:#0F172A;color:#FFFEFB;border-color:#2563EB;">
          <div class="label" style="color:#93C5FD;">IBAN (International Bank Account Number)</div>
          <div class="val mono" style="font-size:18px;letter-spacing:1.5px;color:#FFFEFB;">${account.iban}</div>
        </div>
        <div class="grid">
          <div class="box">
            <div class="label">Code BIC / SWIFT</div>
            <div class="val mono">${account.bic}</div>
          </div>
          <div class="box">
            <div class="label">Numéro de compte</div>
            <div class="val mono">${account.accountNumber}</div>
          </div>
          <div class="box">
            <div class="label">Domiciliation</div>
            <div class="val">BestCash Banque en Ligne — Paris, France</div>
          </div>
          <div class="box">
            <div class="label">Devise du compte</div>
            <div class="val">EUR (€)</div>
          </div>
        </div>
      </div>
      <div class="footer">
        <span>Document officiel BestCash — Édité le ${dateStr}</span>
        <span>Certifié SSL/TLS 256-bit</span>
      </div>
    </div>
    `
  );
}

export function downloadTransactionReceiptPdf(
  tx: Transaction,
  account: BankAccount,
  locale: Locale
): boolean {
  const formattedAmount = `${tx.amount > 0 ? "+" : ""}${formatCurrency(
    tx.amount,
    locale,
    account.currency || "EUR"
  )}`;
  const statusLabel =
    tx.status === "approved"
      ? "Validée et exécutée"
      : tx.status === "pending"
      ? "En attente de validation"
      : "Rejetée";

  return openPrintableDocument(
    `Reçu BestCash - ${tx.reference}`,
    `
    <div class="doc">
      <div class="header">
        <div>
          <div class="brand">BEST<span>CASH</span></div>
          <div class="brand-sub">BANQUE EN LIGNE</div>
        </div>
        <div class="doc-type">Avis d'opération<br/>${tx.reference}</div>
      </div>
      <div class="content">
        <div class="box" style="text-align:center;margin-bottom:18px;">
          <div class="label">${tx.label}</div>
          <div class="val mono" style="font-size:28px;margin-top:6px;color:${
            tx.amount > 0 ? "#15803D" : "#0F172A"
          };">${formattedAmount}</div>
          <div style="margin-top:6px;font-size:12px;font-weight:700;color:#54645F;">Statut : ${statusLabel}</div>
        </div>
        <div class="grid">
          <div class="box">
            <div class="label">Titulaire</div>
            <div class="val">${account.fullName}</div>
          </div>
          <div class="box">
            <div class="label">Compte concerné</div>
            <div class="val mono">${account.accountNumber}</div>
          </div>
          <div class="box">
            <div class="label">${tx.amount > 0 ? "Émetteur" : "Bénéficiaire / Commerçant"}</div>
            <div class="val">${tx.counterparty}</div>
          </div>
          <div class="box">
            <div class="label">Date et heure</div>
            <div class="val">${tx.date}</div>
          </div>
          ${
            tx.counterpartyIban
              ? `<div class="box" style="grid-column:1 / -1;"><div class="label">IBAN contrepartie</div><div class="val mono">${tx.counterpartyIban}</div></div>`
              : ""
          }
          ${
            tx.rejectionReason
              ? `<div class="box" style="grid-column:1 / -1;background:#FEF2F2;border-color:#FECACA;"><div class="label" style="color:#991B1B;">Motif du rejet</div><div class="val" style="color:#991B1B;">${tx.rejectionReason}</div></div>`
              : ""
          }
        </div>
      </div>
      <div class="footer">
        <span>Référence : ${tx.reference}</span>
        <span>BestCash Banque en Ligne — Document certifié</span>
      </div>
    </div>
    `
  );
}
