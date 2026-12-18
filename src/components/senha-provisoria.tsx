"use client";
import { useActionState } from "react";
import { criarComSenhaProvisoria } from "@/app/(app)/vendedores/actions";

const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";

export function SenhaProvisoria({ dono }: { dono: boolean }) {
  const [estado, acao, pendente] = useActionState(criarComSenhaProvisoria, undefined);
  return (
    <form action={acao} className="mt-4 flex flex-wrap gap-2">
      <input name="nome" required placeholder="Nome" maxLength={80} className={`${caixa} w-40`} />
      <input name="email" type="email" required placeholder="E-mail da pessoa" className={`${caixa} min-w-48 flex-1`} />
      {dono ? <select name="papel" className={caixa}><option value="vendedor">vendedor</option><option value="gestor">gestor</option></select> : <input type="hidden" name="papel" value="vendedor" />}
      <button disabled={pendente} className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Criar com senha provisória</button>
      {estado?.erro && <p className="w-full text-sm text-red-800/80">{estado.erro}</p>}
      {estado?.senha && <p className="w-full rounded-lg bg-areia px-3 py-2 text-sm">Acesso criado para <b>{estado.email}</b>. Senha provisória: <b className="select-all font-mono">{estado.senha}</b>. Ela aparece só agora; a pessoa troca no primeiro login.</p>}
    </form>
  );
}
