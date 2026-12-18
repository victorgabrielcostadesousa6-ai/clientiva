import { notFound } from "next/navigation";
import Link from "next/link";
import { empresaAtual, linkWhatsapp } from "@/lib/empresa";
import { ContatoForm } from "@/components/contato-form";
import { apagarContato } from "../actions";
import { registrarInteracao, apagarInteracao, criarTarefa } from "../../tarefas-actions";
import { TarefaItem } from "@/components/tarefa-item";
import { formatarDataHora } from "@/lib/datas";

const TIPOS: Record<string, string> = { ligacao: "Ligação", mensagem: "Mensagem", reuniao: "Reunião", nota: "Nota" };

export default async function DetalheContato({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, papel } = await empresaAtual();
  // O RLS devolve vazio se o contato for de outra empresa.
  const { data: contato } = await supabase.from("contatos").select("*").eq("id", id).maybeSingle();
  if (!contato) notFound();
  const { data: origens } = await supabase.from("origens").select("id, nome").order("nome");
  const wa = linkWhatsapp(contato.telefone);
  const { data: interacoes } = await supabase.from("interacoes").select("id, tipo, descricao, data").eq("contato_id", id).order("data", { ascending: false });
  const { data: tarefas } = await supabase.from("tarefas").select("id, titulo, data_hora, concluida").eq("contato_id", id).eq("concluida", false).order("data_hora");
  const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";
  return (
    <>
      <Link href="/contatos" className="text-sm text-bronze underline">← Contatos</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{contato.nome}</h1>
        {wa && <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-salvia px-3 py-1.5 text-sm text-grafite hover:opacity-90">Chamar no WhatsApp</a>}
      </div>
      <ContatoForm contato={contato} origens={origens ?? []} />
      <h2 className="mb-2 mt-10 text-base font-semibold">Tarefas</h2>
      <form action={criarTarefa} className="mb-3 flex max-w-xl flex-wrap gap-2">
        <input type="hidden" name="contato_id" value={id} />
        <input name="titulo" required placeholder="Nova tarefa" className={`${caixa} min-w-48 flex-1`} />
        <input name="data_hora" type="datetime-local" required className={caixa} />
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Adicionar</button>
      </form>
      {!!tarefas?.length && (
        <ul className="mb-2 max-w-xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
          {tarefas.map((t) => <TarefaItem key={t.id} t={t} />)}
        </ul>
      )}

      <h2 className="mb-2 mt-10 text-base font-semibold">Histórico</h2>
      <form action={registrarInteracao.bind(null, id)} className="mb-3 flex max-w-xl flex-wrap gap-2">
        <select name="tipo" className={caixa}>
          {Object.entries(TIPOS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <input name="descricao" required placeholder="O que aconteceu?" className={`${caixa} min-w-48 flex-1`} />
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Registrar</button>
      </form>
      <ul className="max-w-xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
        {!interacoes?.length && <li className="px-4 py-3 text-sm text-grafite/70">Nenhuma interação registrada.</li>}
        {interacoes?.map((i) => (
          <li key={i.id} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p><span className="font-medium text-bronze">{TIPOS[i.tipo]}</span> · <span className="text-xs text-grafite/70">{formatarDataHora(i.data)}</span></p>
              <p>{i.descricao}</p>
            </div>
            <form action={apagarInteracao.bind(null, i.id, id)}><button className="text-xs text-grafite/50 underline">apagar</button></form>
          </li>
        ))}
      </ul>

      {(papel === "dono" || papel === "gestor") && (
        <form action={apagarContato.bind(null, id)} className="mt-8">
          <button className="text-sm text-red-800/80 underline">Apagar contato</button>
        </form>
      )}
    </>
  );
}
