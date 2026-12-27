import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { withBase } from "@/lib/format";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Mediqora Remedies",
  description: "Mediqora Remedies — Pharmaceutical ERP, Billing & Inventory",
  icons: {
    icon: withBase("/img/favicon.png"),
    apple: withBase("/img/logo.png"),
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
