import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { withBase } from "@/lib/format";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "SAAMPARK Pharmacy",
  description: "Pharmacy Management System — Billing, Inventory & Portals",
  icons: {
    icon: withBase("/img/favicon.svg"),
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
