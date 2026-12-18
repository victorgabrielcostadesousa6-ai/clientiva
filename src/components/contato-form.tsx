"use client";
import { startTransition, useActionState, useState } from "react";
import { mostrarDocumento, salvarContato } from "@/app/(app)/contatos/actions";

type Contato = { id: string; nome: string; telefone: string | null; email: string | null; origem_id: string | null; tags: string[]; observacoes: string | null; status?: string; aniversario?: string | null; tipo_pessoa?: string; documento?: string | null; razao_social?: string | null; organizacao_nome?: string | null; campanha?: string | null; fonte_utm?: string | null; campos?: Record<string, string> };
export type CampoDef = { id: string; nome: string; tipo: string };

const campo = "mb-4 w-full rounded-lg border border-linha bg-white px-3 py-2 outline-none focus:border-champanhe";

export function ContatoForm({ contato, origens, camposDef = [], organizacoes = [], podeVerDoc = false }: { podeVerDoc?: boolean; contato?: Contato; origens: { id: string; nome: string }[]; camposDef?: CampoDef[]; organizacoes?: string[] }) {
  const [estado, acao, pendente] = useActionState(salvarContato.bind(null, contato?.id ?? null), undefined);
  const [pj, setPj] = useState(contato?.tipo_pessoa === "pj");
  // Em contato já salvo, CPF/CNPJ aparece mascarado até a pessoa pedir para ver ou alterar
  const [doc, setDoc] = useState<{ valor: string; livre: boolean }>({ valor: contato?.documento ?? "", livre: !contato?.documento });
  const editando = !!contato?.documento;
  return (
    <form onSubmit={(e) => { e.preventDefault(); const dados = new FormData(e.currentTarget); startTransition(() => acao(dados)); }} className="max-w-xl">
      {estado?.duplicado && <input type="hidden" name="ignorar_duplicado" value="1" />}
      <div className="mb-4 flex gap-4 text-sm">
        <label className="flex items-center gap-1.5"><input type="radio" name="tipo_pessoa" value="pf" checked={!pj} onChange={() => setPj(false)} /> Pessoa física</label>
        <label className="flex items-center gap-1.5"><input type="radio" name="tipo_pessoa" value="pj" checked={pj} onChange={() => setPj(true)} /> Pessoa jurídica</label>
      </div>
      <label className="mb-1 block text-sm">{pj ? "Nome do contato na empresa *" : "Nome *"}</label>
      <input name="nome" required defaultValue={contato?.nome} className={campo} />
      <label className="mb-1 block text-sm">{pj ? "CNPJ" : "CPF"}</label>
      <div className="mb-4 flex gap-2">
        <input name="documento" value={doc.valor} readOnly={!doc.livre} onChange={(e) => setDoc({ valor: e.target.value, livre: true })} maxLength={20} placeholder={pj ? "00.000.000/0000-00" : "000.000.000-00"} className={campo.replace("mb-4 ", "") + (doc.livre ? "" : " bg-areia")} />
        {editando && !doc.livre && (<>
          {podeVerDoc && <button type="button" onClick={async () => { const v = await mostrarDocumento(contato!.id); if (v) setDoc({ valor: v, livre: true }); }} className="shrink-0 rounded-lg border border-linha bg-white px-3 text-sm hover:bg-areia">Mostrar</button>}
          <button type="button" onClick={() => setDoc({ valor: "", livre: true })} className="shrink-0 rounded-lg border border-linha bg-white px-3 text-sm hover:bg-areia">Alterar</button>
        </>)}
        {doc.livre && editando && <input type="hidden" name="documento_alterado" value="1" />}
      </div>
      {pj && (<><label className="mb-1 block text-sm">Razão social</label>
      <input name="razao_social" defaultValue={contato?.razao_social ?? ""} maxLength={120} className={campo} /></>)}
      <div className="grid gap-x-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm">Telefone / WhatsApp</label>
          <input name="telefone" defaultValue={contato?.telefone ?? ""} placeholder="(65) 99999-9999" className={campo} />
        </div>
        <div>
          <label className="mb-1 block text-sm">E-mail</label>
          <input name="email" type="email" defaultValue={contato?.email ?? ""} className={campo} />
        </div>
      </div>
      <label className="mb-1 block text-sm">Origem</label>
      <select name="origem_id" defaultValue={contato?.origem_id ?? ""} className={campo}>
        <option value="">—</option>
        {origens.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
      </select>
      <label className="mb-1 block text-sm">Status</label>
      <select name="status" defaultValue={contato?.status ?? "lead"} className={campo}>
        <option value="lead">Lead</option><option value="cliente">Cliente</option><option value="descartado">Descartado</option>
      </select>
      <label className="mb-1 block text-sm">{pj ? "Empresa (nome fantasia)" : "Empresa onde trabalha (opcional)"}</label>
      <input name="organizacao" list="lista-organizacoes" maxLength={120} defaultValue={contato?.organizacao_nome ?? ""} placeholder="Ex.: Padaria Pão Quente" className={campo} />
      <datalist id="lista-organizacoes">{organizacoes.map((o) => <option key={o} value={o} />)}</datalist>
      <label className="mb-1 block text-sm">Aniversário</label>
      <input name="aniversario" type="date" defaultValue={contato?.aniversario ?? ""} className={campo} />
      {contato?.campanha && <p className="mb-4 text-sm text-suave">Chegou pela campanha <b>{contato.campanha}</b>{contato.fonte_utm ? ` (${contato.fonte_utm})` : ""}.</p>}
      <label className="mb-1 block text-sm">Tags (separadas por vírgula)</label>
      <input name="tags" defaultValue={contato?.tags.join(", ") ?? ""} placeholder="quente, instagram" className={campo} />
      {camposDef.map((c) => (
        <div key={c.id}>
          <label className="mb-1 block text-sm">{c.nome}</label>
          <input name={`campo_${c.id}`} type={c.tipo === "numero" ? "number" : c.tipo === "data" ? "date" : "text"} step="any" maxLength={200}
            defaultValue={contato?.campos?.[c.id] ?? ""} className={campo} />
        </div>
      ))}
      <label className="mb-1 block text-sm">Observações</label>
      <textarea name="observacoes" rows={4} defaultValue={contato?.observacoes ?? ""} className={campo} />
      {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className="rounded-lg bg-champanhe px-5 py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">
        {pendente ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
