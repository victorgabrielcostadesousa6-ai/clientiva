"use client";
// Endereço inválido ou sem acesso: devolve a pessoa para a página em que estava.
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function NaoEncontrado() {
  const router = useRouter();
  useEffect(() => {
    if (history.length > 1) router.back();
    else router.replace("/");
  }, [router]);
  return <p className="p-6 text-sm text-suave">Esta página não existe ou você não tem acesso. Voltando…</p>;
}
