import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { Kanban, type NegocioCartao } from "@/components/kanban";
import { formatarPrazo } from "@/lib/prazo";
import { CartoesMetricas, metricasDoFunil, moeda } from "@/components/metricas";
import { FiltrosSalvos } from "@/components/filtros-salvos";
import { mesAtual } from "@/lib/datas";
import { Icone } from "@/components/icones";

type Busca = { visao?: string; situacao?: string; q?: string; produto?: string; ate?: string; funil?: string };
const CORES_ABERTAS = ["#a26a73", "#a5896d", "#463638", "#781f3e", "#c07a4f", "#6b5b7a"];

export default async function Funil({ searchParams }: { searchParams: Promise<Busca> }) {
  const { visao = "quadro", situacao = "abertos", q = "", produto = "", ate = "", funil: funilParam = "" } = await searchParams;
  const { supabase } = await empresaAtual();
  const [{ data: etapasTodas }, { data: negociosTodos }, { data: produtos }, { data: radarLista }, { data: funis }] = await Promise.all([
    supabase.from("etapas_funil").select("id, nome, tipo, funil_id, probabilidade, cor").order("ordem"),
    supabase.from("negocios").select("id, titulo, valor, status, etapa_id, produto_id, data_prevista, criado_em, fechado_em, contato_id, contatos(nome), produtos(nome)").order("criado_em", { ascending: false }).limit(5000),
    supabase.from("produtos").select("id, nome").order("nome"),
    supabase.from("contatos_radar").select("contato_id, temperatura").in("temperatura", ["quente", "morno"]).limit(10000),
    supabase.from("funis").select("id, nome").order("ordem"),
  ]);
  const funilAtual = funis?.find((f) => f.id === funilParam) ?? funis?.[0];
  const idsEtapasDoFunil = new Set((etapasTodas ?? []).filter((e) => e.funil_id === funilAtual?.id).map((e) => e.id));
  const negocios = (negociosTodos ?? []).filter((n) => idsEtapasDoFunil.has(n.etapa_id));
  const temperaturas = new Map((radarLista ?? []).map((r) => [r.contato_id, r.temperatura as string]));
  let abertasIdx = 0;
  const etapas = (etapasTodas ?? []).filter((e) => e.funil_id === funilAtual?.id).map((e) => { const padrao = e.tipo === "ganho" ? "#2ba267" : e.tipo === "perdido" ? "#de6868" : CORES_ABERTAS[abertasIdx++ % CORES_ABERTAS.length]; return { ...e, cor: e.cor ?? padrao }; });
  const todos = negocios;
  const probEtapa = new Map(etapas.map((e) => [e.id, Number((e as { probabilidade?: number }).probabilidade ?? 0) / 100]));
  const fimMes = mesAtual().fim.toISOString().slice(0, 10);
  const previsao = negocios.filter((n) => n.status === "aberto").reduce((a, n) => {
    const v = Number(n.valor) * (probEtapa.get(n.etapa_id) ?? 0);
    return { total: a.total + v, mes: a.mes + (n.data_prevista && n.data_prevista < fimMes ? v : 0) };
  }, { total: 0, mes: 0 });
  const termo = q.toLowerCase();
  const filtrados = todos.filter((n) => {
    const contato = (n.contatos as unknown as { nome: string } | null)?.nome ?? "";
    return (situacao === "todos" || (situacao === "fechados" ? n.status !== "aberto" : n.status === "aberto"))
      && (!termo || (n.titulo + " " + contato).toLowerCase().includes(termo))
      && (!produto || n.produto_id === produto)
      && (!ate || (n.data_prevista && n.data_prevista <= ate));
  });
  const cartoes: NegocioCartao[] = filtrados.map((n) => ({
    id: n.id, titulo: n.titulo, valor: Number(n.valor), etapa_id: n.etapa_id,
    contato: (n.contatos as unknown as { nome: string } | null)?.nome ?? null,
    tag: (n.produtos as unknown as { nome: string } | null)?.nome ?? null, prazo: n.data_prevista,
    temp: n.status === "aberto" ? temperaturas.get(n.contato_id) ?? "frio" : null,
  }));
  const etapasVisiveis = etapas.filter((e) => situacao === "todos" || (situacao === "fechados" ? e.tipo !== "aberta" : e.tipo === "aberta"));
  const nomeEtapa = (id: string) => etapas.find((e) => e.id === id)?.nome ?? "";

  const alvo = (o: Partial<Busca>) => {
    const p = new URLSearchParams({ visao, situacao, ...(q && { q }), ...(produto && { produto }), ...(ate && { ate }), ...(funilAtual && { funil: funilAtual.id }), ...o } as Record<string, string>);
    return `/funil?${p.toString()}`;
  };
  const sel = "h-10 rounded-[9px] border border-linha bg-white px-3 text-[13px] font-medium";

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-[29px] font-bold leading-tight">Funil de vendas</h1><p className="mt-1 text-suave">Acompanhe seus negócios em cada etapa da venda.</p></div>
        <div className="flex flex-wrap gap-2">
          <a href="/exportar/negocios" className="flex h-10 items-center gap-2 rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia"><Icone nome="baixar" />Exportar CSV</a>
          <Link href={`/funil/novo${funilAtual ? `?funil=${funilAtual.id}` : ""}`} className="flex h-10 items-center gap-2 rounded-[9px] bg-champanhe px-4 text-[13px] font-semibold hover:opacity-90"><Icone nome="mais" />Novo negócio</Link>
        </div>
      </div>

      {(funis?.length ?? 0) > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {funis?.map((fu) => (
            <Link key={fu.id} href={alvo({ funil: fu.id })} className={`rounded-full border px-4 py-1.5 text-[13px] font-semibold ${fu.id === funilAtual?.id ? "border-champanhe bg-champanhe text-white" : "border-linha bg-white hover:bg-areia"}`}>{fu.nome}</Link>
          ))}
        </div>
      )}

      <CartoesMetricas itens={metricasDoFunil(todos)} />

      {previsao.total > 0 && (
        <section className="mt-4 rounded-[13px] border border-linha bg-card px-[22px] py-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <b className="text-sm">Previsão de vendas deste funil</b>
            <span className="text-xl font-bold text-bronze tabular-nums">{moeda(previsao.total)}</span>
          </div>
          <p className="mt-1 text-xs text-suave">Soma de cada negócio em aberto multiplicada pela chance de fechar da etapa em que ele está. {previsao.mes > 0 && <>Só os que têm prazo neste mês: <b>{moeda(previsao.mes)}</b>.</>}</p>
        </section>
      )}

      <div className="mt-6" />
      <FiltrosSalvos tela="funil" consulta={new URLSearchParams(Object.entries({ funil: funilAtual?.id ?? "", q, produto, ate, situacao: situacao !== "abertos" ? situacao : "" }).filter(([, v]) => v)).toString()} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-px rounded-[10px] bg-[#eee2d5] p-1">
          {[["quadro", "Quadro", "quadro"], ["lista", "Lista", "lista"]].map(([v, nome, ic]) => (
            <Link key={v} href={alvo({ visao: v })} className={`flex h-8 items-center gap-2 rounded-[7px] px-3 text-[13px] font-semibold ${visao === v ? "bg-white text-grafite shadow-sm" : "text-[#617086]"}`}><Icone nome={ic} />{nome}</Link>
          ))}
        </div>
        <form className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="visao" value={visao} />
          {funilAtual && <input type="hidden" name="funil" value={funilAtual.id} />}
          <input name="q" defaultValue={q} placeholder="Negócio ou contato" className="h-10 w-44 rounded-[9px] border border-linha bg-white px-3 text-[13px]" />
          <select name="produto" defaultValue={produto} className={sel}><option value="">Todos os produtos</option>{produtos?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
          <input name="ate" type="date" defaultValue={ate} title="Prazo até" className={sel} />
          <select name="situacao" defaultValue={situacao} className={sel}><option value="abertos">Em aberto</option><option value="fechados">Fechados</option><option value="todos">Todos os negócios</option></select>
          <button className="h-10 rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia">Aplicar</button>
          {(q || produto || ate || situacao !== "abertos") && <Link href={`/funil?visao=${visao}`} className="text-[13px] text-bronze underline">Limpar</Link>}
        </form>
      </div>

      {visao === "lista" ? (
        <div className="overflow-x-auto rounded-[13px] border border-linha bg-card">
          <table className="w-full whitespace-nowrap text-left text-sm">
            <thead className="bg-areia/60 text-xs text-suave"><tr>{["Negócio", "Contato", "Etapa", "Valor", "Prazo"].map((h) => <th key={h} className="px-[18px] py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {cartoes.map((n) => (
                <tr key={n.id} className="border-t border-linha hover:bg-white">
                  <td className="px-[18px] py-3.5"><Link href={`/funil/${n.id}`} className="font-medium text-champanhe hover:underline">{n.titulo}</Link></td>
                  <td className="px-[18px] py-3.5 text-suave">{n.contato}</td>
                  <td className="px-[18px] py-3.5">{nomeEtapa(n.etapa_id)}</td>
                  <td className="px-[18px] py-3.5 tabular-nums">{moeda(n.valor)}</td>
                  <td className="px-[18px] py-3.5 text-suave">{formatarPrazo(n.prazo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!cartoes.length && <p className="p-6 text-sm text-suave">Nenhum negócio encontrado.</p>}
        </div>
      ) : (
        // key força o quadro a recarregar quando os dados mudam
        <Kanban key={cartoes.map((n) => n.id + n.etapa_id).join()} etapas={etapasVisiveis} negocios={cartoes} />
      )}
    </>
  );
}
