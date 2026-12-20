import type { Metadata } from "next";
import "./globals.css";
import { BestCashProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "BestCash — Banque & Finance",
  description:
    "Plateforme bancaire et gestion de comptes prépayés VISA BestCash.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full bg-[#F9FAFB] text-[#111827] font-sans selection:bg-[#F58220]/20 selection:text-[#111827]">
        <BestCashProvider>{children}</BestCashProvider>
      </body>
    </html>
  );
}
