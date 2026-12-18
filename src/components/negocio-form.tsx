"use client";
import { useActionState, useState } from "react";
import { salvarNegocio } from "@/app/(app)/funil/actions";

const campo = "mb-4 w-full rounded-lg border border-linha bg-white px-3 py-2 outline-none focus:border-champanhe";
type Op = { id: string; nome: string };
export type NegocioEdicao = { id: string; titulo: string; contato_id: string; produto_id: string | null; valor: number; etapa_id: string; data_prevista: string | null };

export function NegocioForm({ contatos, produtos, etapas, negocio, etapaInicial }: { contatos: Op[]; produtos: (Op & { valor_padrao: number })[]; etapas: Op[]; negocio?: NegocioEdicao; etapaInicial?: string }) {
  const [estado, acao, pendente] = useActionState(salvarNegocio.bind(null, negocio?.id ?? null), undefined);
  const [novo, setNovo] = useState(false);
  return (
    <form action={acao} className="max-w-xl">
      <label className="mb-1 block text-sm">Título *</label>
      <input name="titulo" required defaultValue={negocio?.titulo} className={campo} placeholder="Ex.: Site institucional" />
      <div className="mb-1 flex items-center justify-between">
        <label className="text-sm">Contato *</label>
        {!negocio && <button type="button" onClick={() => setNovo((v) => !v)} className="text-xs text-bronze underline">{novo ? "Escolher contato existente" : "Cadastro rápido: contato novo"}</button>}
      </div>
      {novo ? (
        <div className="mb-4 rounded-lg border border-linha bg-card p-3">
          <input name="novo_nome" required placeholder="Nome do contato *" maxLength={120} className="mb-2 w-full rounded-lg border border-linha bg-white px-3 py-2" />
          <div className="grid gap-2 sm:grid-cols-2">
            <input name="novo_telefone" placeholder="Telefone / WhatsApp" maxLength={30} className="rounded-lg border border-linha bg-white px-3 py-2" />
            <input name="novo_organizacao" placeholder="Empresa do cliente" maxLength={120} className="rounded-lg border border-linha bg-white px-3 py-2" />
          </div>
          <p className="mt-2 text-xs text-suave">O contato e a empresa são criados junto com o negócio.</p>
        </div>
      ) : (
        <select name="contato_id" required defaultValue={negocio?.contato_id ?? ""} className={campo}>
          <option value="">Selecione…</option>
          {contatos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      )}
      <div className="grid gap-x-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm">Produto</label>
          <select name="produto_id" defaultValue={negocio?.produto_id ?? ""} className={campo}>
            <option value="">—</option>
            {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">Valor (R$)</label>
          <input name="valor" inputMode="decimal" defaultValue={negocio ? String(negocio.valor).replace(".", ",") : ""} placeholder="1.500,00" className={campo} />
        </div>
        <div>
          <label className="mb-1 block text-sm">Etapa *</label>
          <select name="etapa_id" required defaultValue={negocio?.etapa_id ?? etapaInicial} className={campo}>
            {etapas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">Data prevista</label>
          <input name="data_prevista" type="date" defaultValue={negocio?.data_prevista ?? ""} className={campo} />
        </div>
      </div>
      {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className="rounded-lg bg-champanhe px-5 py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">
        {pendente ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
