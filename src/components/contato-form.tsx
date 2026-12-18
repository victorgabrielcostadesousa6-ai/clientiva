"use client";
import { useActionState } from "react";
import { salvarContato } from "@/app/(app)/contatos/actions";

type Contato = { id: string; nome: string; telefone: string | null; email: string | null; origem_id: string | null; tags: string[]; observacoes: string | null; status?: string };

const campo = "mb-4 w-full rounded-lg border border-areia bg-white/70 px-3 py-2 outline-none focus:border-champanhe";

export function ContatoForm({ contato, origens }: { contato?: Contato; origens: { id: string; nome: string }[] }) {
  const [estado, acao, pendente] = useActionState(salvarContato.bind(null, contato?.id ?? null), undefined);
  return (
    <form action={acao} className="max-w-xl">
      <label className="mb-1 block text-sm">Nome *</label>
      <input name="nome" required defaultValue={contato?.nome} className={campo} />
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
      <label className="mb-1 block text-sm">Tags (separadas por vírgula)</label>
      <input name="tags" defaultValue={contato?.tags.join(", ") ?? ""} placeholder="quente, instagram" className={campo} />
      <label className="mb-1 block text-sm">Observações</label>
      <textarea name="observacoes" rows={4} defaultValue={contato?.observacoes ?? ""} className={campo} />
      {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className="rounded-lg bg-champanhe px-5 py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">
        {pendente ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}
