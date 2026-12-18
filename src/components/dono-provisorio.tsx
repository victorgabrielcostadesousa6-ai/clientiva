"use client";
import { useActionState } from "react";
import { donoProvisorio } from "@/app/(app)/admin/actions";

export function DonoProvisorio({ empresa }: { empresa: string }) {
  const [estado, acao, pendente] = useActionState(donoProvisorio.bind(null, empresa), undefined);
  return (
    <details className="mt-1 text-xs">
      <summary className="cursor-pointer text-bronze underline">Criar dono com senha provisória</summary>
      <form action={acao} className="mt-2 flex flex-wrap gap-2">
        <input name="nome" required placeholder="Nome" className="rounded-lg border border-linha bg-white px-2 py-1" />
        <input name="email" type="email" required placeholder="E-mail" className="rounded-lg border border-linha bg-white px-2 py-1" />
        <button disabled={pendente} className="rounded-lg border border-linha px-3 py-1">Criar</button>
        {estado?.erro && <p className="w-full text-red-800/80">{estado.erro}</p>}
        {estado?.senha && <p className="w-full rounded-lg bg-areia px-2 py-1">Senha provisória de <b>{estado.email}</b>: <b className="select-all font-mono">{estado.senha}</b> (aparece só agora).</p>}
      </form>
    </details>
  );
}
