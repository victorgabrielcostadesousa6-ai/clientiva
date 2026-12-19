"use client";
// Erro inesperado numa tela: mostra aviso simples e leva de volta, sem expor detalhes.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Erro({ reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => (history.length > 1 ? router.back() : router.replace("/")), 2500);
    return () => clearTimeout(t);
  }, [router]);
  return (
    <div className="p-6 text-sm text-suave">
      <p>Não foi possível abrir esta página. Voltando para onde você estava…</p>
      <button onClick={() => reset()} className="mt-3 text-bronze underline">Tentar de novo</button>
    </div>
  );
}
