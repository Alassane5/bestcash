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
      <body className="min-h-full bg-[#F6F6F4] text-[#141619] font-sans selection:bg-[#141619]/10 selection:text-[#141619]">
        <BestCashProvider>{children}</BestCashProvider>
      </body>
    </html>
  );
}
