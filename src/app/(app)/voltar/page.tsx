"use client";
// Destino dos bloqueios de permissão: volta para a página em que a pessoa estava (ou para Hoje).
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Voltar() {
  const router = useRouter();
  useEffect(() => {
    if (history.length > 1) router.back();
    else router.replace("/");
  }, [router]);
  return <p className="p-6 text-sm text-suave">Você não tem acesso a essa página. Voltando…</p>;
}
