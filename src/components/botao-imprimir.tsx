"use client";
export function BotaoImprimir() {
  return <button onClick={() => window.print()} className="h-10 rounded-[9px] bg-champanhe px-4 text-[13px] font-semibold hover:opacity-90 print:hidden">Imprimir ou salvar em PDF</button>;
}
