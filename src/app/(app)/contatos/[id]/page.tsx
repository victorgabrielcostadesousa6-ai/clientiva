import { redirect } from "next/navigation";
import Link from "next/link";
import { empresaAtual, linkWhatsapp } from "@/lib/empresa";
import { ContatoForm } from "@/components/contato-form";
import { apagarContato, anonimizarContato } from "../actions";
import { Temperatura, haQuanto } from "@/components/temperatura";
import { registrarInteracao, apagarInteracao, criarTarefa } from "../../tarefas-actions";
import { TarefaItem } from "@/components/tarefa-item";
import { formatarDataHora } from "@/lib/datas";

const TIPOS: Record<string, string> = { ligacao: "Ligação", mensagem: "Mensagem", reuniao: "Reunião", nota: "Nota" };

export default async function DetalheContato({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, papel } = await empresaAtual();
  const mascarar = (d: string | null) => (d ? d.replace(/\d(?=(?:\D*\d){2})/g, "•") : null);
  // O RLS devolve vazio se o contato for de outra empresa.
  const { data: contato } = await supabase.from("contatos").select("*").eq("id", id).maybeSingle();
  if (!contato) redirect("/contatos?aviso=nao-encontrado");
  const { data: orgs } = await supabase.from("organizacoes").select("id, nome").order("nome");
  const { data: origens } = await supabase.from("origens").select("id, nome").order("nome");
  const { data: camposDef } = await supabase.from("campos_personalizados").select("id, nome, tipo").order("ordem");
  const { data: negocios } = await supabase.from("negocios").select("id, titulo, valor, status, criado_em, etapas_funil(nome)").eq("contato_id", id).order("criado_em", { ascending: false });
  const { data: feitas } = await supabase.from("tarefas").select("id, titulo, data_hora").eq("contato_id", id).eq("concluida", true).order("data_hora", { ascending: false }).limit(20);
  const wa = linkWhatsapp(contato.telefone);
  const { data: radar } = await supabase.from("contatos_radar").select("ultimo_contato_em, pontos, temperatura").eq("contato_id", id).maybeSingle();
  const { data: interacoes } = await supabase.from("interacoes").select("id, tipo, descricao, data").eq("contato_id", id).order("data", { ascending: false });
  const { data: tarefas } = await supabase.from("tarefas").select("id, titulo, data_hora, concluida").eq("contato_id", id).eq("concluida", false).order("data_hora");
  // Linha do tempo: interações, tarefas concluídas e negócios criados, do mais novo ao mais antigo
  const linha = [
    ...(interacoes ?? []).map((i) => ({ chave: "i" + i.id, data: i.data, rotulo: TIPOS[i.tipo], texto: i.descricao, apagar: i.id })),
    ...(feitas ?? []).map((t) => ({ chave: "t" + t.id, data: t.data_hora, rotulo: "Tarefa concluída", texto: t.titulo, apagar: null as string | null })),
    ...(negocios ?? []).map((n) => ({ chave: "n" + n.id, data: n.criado_em, rotulo: "Negócio criado", texto: n.titulo, apagar: null as string | null })),
  ].sort((a, b) => b.data.localeCompare(a.data));
  const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";
  return (
    <>
      <Link href="/contatos" className="text-sm text-bronze underline">← Contatos</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold">{contato.nome}</h1>
        <Link href={`/mensagens?c=${id}`} className="rounded-lg border border-linha bg-white px-3 py-1.5 text-sm font-semibold hover:bg-areia">Mensagens prontas</Link>
        <Temperatura valor={radar?.temperatura} />
        <span className="text-sm text-grafite/60">Último contato: {haQuanto(radar?.ultimo_contato_em)} · {radar?.pontos ?? 0} pontos</span>
        {wa && <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-salvia px-3 py-1.5 text-sm text-grafite hover:opacity-90">Chamar no WhatsApp</a>}
      </div>
      <ContatoForm podeVerDoc={papel === "dono" || papel === "gestor"} contato={{ ...contato, documento: mascarar(contato.documento), organizacao_nome: orgs?.find((o) => o.id === contato.organizacao_id)?.nome ?? null }} organizacoes={(orgs ?? []).map((o) => o.nome)} origens={origens ?? []} camposDef={camposDef ?? []} />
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

      <h2 className="mb-2 mt-10 text-base font-semibold">Negócios</h2>
      <ul className="mb-8 max-w-xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
        {!negocios?.length && <li className="px-4 py-3 text-sm text-grafite/70">Nenhum negócio ainda.</li>}
        {negocios?.map((n) => (
          <li key={n.id}><Link href={`/funil/${n.id}`} className="flex justify-between px-4 py-3 text-sm hover:bg-areia/50"><span>{n.titulo} <span className="text-suave">· {(n.etapas_funil as unknown as { nome: string } | null)?.nome}</span></span><b className="tabular-nums">{Number(n.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</b></Link></li>
        ))}
      </ul>

      <h2 className="mb-2 mt-10 text-base font-semibold">Linha do tempo</h2>
      <form action={registrarInteracao.bind(null, id)} className="mb-3 flex max-w-xl flex-wrap gap-2">
        <select name="tipo" className={caixa}>
          {Object.entries(TIPOS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
        </select>
        <input name="descricao" required placeholder="O que aconteceu?" className={`${caixa} min-w-48 flex-1`} />
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Registrar</button>
      </form>
      <ul className="max-w-xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
        {!linha.length && <li className="px-4 py-3 text-sm text-grafite/70">Nada registrado ainda.</li>}
        {linha.map((i) => (
          <li key={i.chave} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p><span className="font-medium text-bronze">{i.rotulo}</span> · <span className="text-xs text-grafite/70">{formatarDataHora(i.data)}</span></p>
              <p>{i.texto}</p>
            </div>
            {i.apagar && <form action={apagarInteracao.bind(null, i.apagar, id)}><button className="text-xs text-grafite/50 underline">apagar</button></form>}
          </li>
        ))}
      </ul>

      {(papel === "dono" || papel === "gestor") && (
        <section className="mt-10 max-w-xl rounded-xl border border-linha bg-card p-4">
          <h2 className="mb-1 text-base font-semibold">Privacidade (LGPD)</h2>
          <p className="mb-3 text-sm text-suave">Atenda o pedido do titular: baixe todos os dados deste contato ou anonimize (apaga nome, telefone, e-mail, observações e histórico, e mantém só os números de vendas).</p>
          <div className="flex flex-wrap items-center gap-4">
            <a href={`/exportar/contato/${id}`} className="rounded-lg border border-linha bg-white px-3 py-1.5 text-sm hover:border-champanhe">Baixar dados do contato</a>
            <form action={anonimizarContato.bind(null, id)}><button className="text-sm text-red-800/80 underline">Anonimizar contato</button></form>
            <form action={apagarContato.bind(null, id)}><button className="text-sm text-red-800/80 underline">Apagar contato</button></form>
          </div>
        </section>
      )}
    </>
  );
}
