"use client";
import { useState } from "react";

export function CopiarLink({ token }: { token: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}/cadastro?t=${token}`); setOk(true); setTimeout(() => setOk(false), 1500); }} className="text-xs text-bronze underline">{ok ? "link copiado" : "copiar link do convite"}</button>
  );
}
