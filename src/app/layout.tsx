import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";

// Fonte do layout novo (mantém o nome da variável usada nos estilos)
const inter = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Clientiva",
  description: "CRM para quem vende pela internet",
  appleWebApp: { capable: true, title: "Clientiva", statusBarStyle: "black-translucent" },
  icons: { apple: "/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#781f3e" };

// Faixa de aviso: só aparece no ambiente de testes (QA), nunca na produção
const ehQA = process.env.NEXT_PUBLIC_AMBIENTE === "qa" || (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").includes("cxrvzjywfoxfabgoenuc");

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const escuro = (await cookies()).get("tema")?.value === "escuro";
  return (
    <html lang="pt-BR" className={`${inter.variable}${escuro ? " escuro" : ""}`}>
      <body className="min-h-screen antialiased">
        {children}
        {ehQA && <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] bg-amber-400 py-0.5 text-center text-[11px] font-bold tracking-wide text-black" data-nao-imprimir>AMBIENTE DE TESTE · os dados daqui não são de clientes reais</div>}
      </body>
    </html>
  );
}
