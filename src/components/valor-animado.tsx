"use client";
// Número que "sobe" de zero até o valor ao aparecer (respeita prefers-reduced-motion)
import { useLayoutEffect, useState } from "react";

const formatar = (v: number, f: "moeda" | "inteiro" | "percent") =>
  f === "moeda" ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })
  : f === "percent" ? v.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + "%"
  : Math.round(v).toLocaleString("pt-BR");

export function ValorAnimado({ numero, formato }: { numero: number; formato: "moeda" | "inteiro" | "percent" }) {
  const [v, setV] = useState(numero);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || numero === 0) { setV(numero); return; }
    let raf = 0;
    const ini = performance.now(), dur = 900;
    setV(0);
    const passo = (t: number) => {
      const p = Math.min(1, (t - ini) / dur);
      setV(numero * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [numero]);
  return <>{formatar(v, formato)}</>;
}
