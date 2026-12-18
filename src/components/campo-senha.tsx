"use client";
// Campo de senha com botão para mostrar o que foi digitado (menos erros de digitação).
import { useState } from "react";

export function CampoSenha({ className = "", ...resto }: React.InputHTMLAttributes<HTMLInputElement>) {
  const [ver, setVer] = useState(false);
  const margem = className.match(/\bmb-\d+\b/)?.[0] ?? "";
  const classeInput = className.replace(/\bmb-\d+\b/, "").trim();
  return (
    <div className={`relative ${margem}`}>
      <input {...resto} type={ver ? "text" : "password"} className={`${classeInput} pr-20`} />
      <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Ocultar senha" : "Mostrar senha"} aria-pressed={ver} className="absolute inset-y-0 right-2 my-auto h-8 rounded-md px-2 text-xs font-medium text-bronze hover:bg-areia">
        {ver ? "Ocultar" : "Mostrar"}
      </button>
    </div>
  );
}
