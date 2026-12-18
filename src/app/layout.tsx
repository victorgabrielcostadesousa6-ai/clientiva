import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Clientiva",
  description: "CRM para quem vende pela internet",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const escuro = (await cookies()).get("tema")?.value === "escuro";
  return (
    <html lang="pt-BR" className={`${inter.variable}${escuro ? " escuro" : ""}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
