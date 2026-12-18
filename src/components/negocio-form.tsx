"use client";
import { useActionState } from "react";
import { criarNegocio } from "@/app/(app)/funil/actions";

const campo = "mb-4 w-full rounded-lg border border-areia bg-white/70 px-3 py-2 outline-none focus:border-champanhe";
type Op = { id: string; nome: string };

export function NegocioForm({ contatos, produtos, etapas }: { contatos: Op[]; produtos: (Op & { valor_padrao: number })[]; etapas: Op[] }) {
  const [estado, acao, pendente] = useActionState(criarNegocio, undefined);
  return (
    <form action={acao} className="max-w-xl">
      <label className="mb-1 block text-sm">Título *</label>
      <input name="titulo" required className={campo} placeholder="Ex.: Site institucional" />
      <label className="mb-1 block text-sm">Contato *</label>
      <select name="contato_id" required className={campo}>
        <option value="">Selecione…</option>
        {contatos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
      </select>
      <div className="grid gap-x-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm">Produto</label>
          <select name="produto_id" className={campo}>
            <option value="">—</option>
            {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">Valor (R$)</label>
          <input name="valor" inputMode="decimal" placeholder="1.500,00" className={campo} />
        </div>
        <div>
          <label className="mb-1 block text-sm">Etapa *</label>
          <select name="etapa_id" required className={campo}>
            {etapas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">Data prevista</label>
          <input name="data_prevista" type="date" className={campo} />
        </div>
      </div>
      {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className="rounded-lg bg-champanhe px-5 py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">
        {pendente ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
