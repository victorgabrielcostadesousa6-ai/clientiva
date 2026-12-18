"use client";
import { useState } from "react";

export function MensagemAcoes({ texto, telefone }: { texto: string; telefone: string | null }) {
  const [ok, setOk] = useState(false);
  const n = (telefone ?? "").replace(/\D/g, "");
  const wa = `https://wa.me/${n ? (n.length <= 11 ? "55" + n : n) : ""}?text=${encodeURIComponent(texto)}`;
  return (
    <div className="flex gap-2">
      <button type="button" onClick={async () => { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 1500); }} className="h-8 rounded-lg border border-linha bg-white px-3 text-xs font-semibold hover:bg-areia">{ok ? "Copiado" : "Copiar"}</button>
      <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center rounded-lg bg-salvia px-3 text-xs font-semibold text-grafite">Abrir no WhatsApp</a>
    </div>
  );
}
