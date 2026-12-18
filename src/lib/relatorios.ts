// Dados e tabelas dos relatórios da gestão (o RLS já limita tudo à empresa do gestor)
import type { SupabaseClient } from "@supabase/supabase-js";
import { mesAtual } from "@/lib/datas";

export const TIPOS = [
  { id: "resumo", nome: "Resumo da equipe" },
  { id: "vendas", nome: "Vendas" },
  { id: "leads", nome: "Leads por origem" },
  { id: "temperatura", nome: "Leads quentes e frios" },
  { id: "conversao", nome: "Conversão e assertividade" },
  { id: "perdas", nome: "Motivos de perda" },
  { id: "atividades", nome: "Atividades" },
  { id: "metas", nome: "Meta contra realizado" },
] as const;
export type TipoRel = (typeof TIPOS)[number]["id"];

export type Tabela = { titulo: string; nota?: string; colunas: string[]; linhas: (string | number)[][]; grafico?: { nome: string; valor: number; texto?: string }[] };

const FUSO = "-04:00";
export const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
const pctTxt = (a: number, b: number) => (b > 0 ? `${pct(a, b).toString().replace(".", ",")}%` : "—");

export function periodoPadrao(de?: string, ate?: string) {
  const m = mesAtual();
  const ini = m.inicio.toISOString();
  const hojeSp = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date());
  const rx = /^\d{4}-\d{2}-\d{2}$/;
  const d = de && rx.test(de) ? de : new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date(ini));
  const a = ate && rx.test(ate) ? ate : hojeSp;
  return { de: d, ate: a, inicio: new Date(`${d}T00:00:00${FUSO}`), fim: new Date(new Date(`${a}T00:00:00${FUSO}`).getTime() + 86400000) };
}

type Mem = { usuario_id: string; nome: string | null; papel: string };
const SEM = "-";

export async function carregar(supabase: SupabaseClient, de?: string, ate?: string, vend?: string) {
  const p = periodoPadrao(de, ate);
  const i = p.inicio.toISOString(), f = p.fim.toISOString();
  const seis = new Date(p.fim.getTime() - 183 * 86400000).toISOString();
  const [mem, origens, criados, fechados, contatos, radar, inter, tarefas, metas, ganhos6] = await Promise.all([
    supabase.from("membros").select("usuario_id, nome, papel").order("nome"),
    supabase.from("origens").select("id, nome"),
    supabase.from("negocios").select("responsavel_id, valor, status").gte("criado_em", i).lt("criado_em", f).limit(10000),
    supabase.from("negocios").select("responsavel_id, valor, status, motivo_perda, criado_em, fechado_em").neq("status", "aberto").gte("fechado_em", i).lt("fechado_em", f).limit(10000),
    supabase.from("contatos").select("id, responsavel_id, origem_id, status, criado_em").limit(20000),
    supabase.from("contatos_radar").select("contato_id, temperatura, ultimo_contato_em").limit(20000),
    supabase.from("interacoes").select("autor_id, tipo, contato_id").gte("data", i).lt("data", f).limit(20000),
    supabase.from("tarefas").select("responsavel_id, concluida, data_hora, concluida_em").gte("data_hora", i).lt("data_hora", f).limit(20000),
    supabase.from("metas").select("usuario_id, mes, valor").gte("mes", seis.slice(0, 10)),
    supabase.from("negocios").select("responsavel_id, valor, fechado_em").eq("status", "ganho").gte("fechado_em", seis).limit(20000),
  ]);
  const equipe = ((mem.data ?? []) as Mem[]).filter((m) => (!vend || m.usuario_id === vend));
  const nomes = new Map(((mem.data ?? []) as Mem[]).map((m) => [m.usuario_id, m.nome ?? "Sem nome"]));
  const dono = (r: string | null) => r ?? SEM;
  const filtra = <T extends { responsavel_id?: string | null; autor_id?: string | null }>(l: T[] | null) =>
    (l ?? []).filter((x) => !vend || (("responsavel_id" in x ? x.responsavel_id : x.autor_id) ?? SEM) === vend);
  const contatosPeriodo = filtra((contatos.data ?? []).filter((c) => c.criado_em >= i && c.criado_em < f));
  const tempPor = new Map((radar.data ?? []).map((r) => [r.contato_id, r]));
  const leadsAtuais = filtra((contatos.data ?? []).filter((c) => c.status === "lead"));
  return { p, equipe, nomes, dono, origens: origens.data ?? [], criados: filtra(criados.data), fechados: filtra(fechados.data), contatosPeriodo, leadsAtuais, tempPor, inter: filtra(inter.data), tarefas: filtra(tarefas.data), metas: metas.data ?? [], ganhos6: filtra(ganhos6.data), vend };
}
export type Dados = Awaited<ReturnType<typeof carregar>>;

// Resumo por vendedor (usado no relatório e na tela de desempenho)
export function resumoPorVendedor(d: Dados) {
  const agora = Date.now();
  return d.equipe.map((m) => {
    const id = m.usuario_id;
    const leads = d.contatosPeriodo.filter((c) => c.responsavel_id === id);
    const ganhos = d.fechados.filter((n) => n.responsavel_id === id && n.status === "ganho");
    const perdidos = d.fechados.filter((n) => n.responsavel_id === id && n.status === "perdido");
    const valor = ganhos.reduce((s, n) => s + Number(n.valor), 0);
    const ints = d.inter.filter((x) => x.autor_id === id);
    const tf = d.tarefas.filter((t) => t.responsavel_id === id);
    const feitas = tf.filter((t) => t.concluida).length;
    const atrasadas = tf.filter((t) => !t.concluida && new Date(t.data_hora).getTime() < agora).length;
    const meusLeads = d.leadsAtuais.filter((c) => c.responsavel_id === id);
    const semContato = meusLeads.filter((c) => !d.tempPor.get(c.id)?.ultimo_contato_em).length;
    const quentes = meusLeads.filter((c) => d.tempPor.get(c.id)?.temperatura === "quente").length;
    const frios = meusLeads.filter((c) => (d.tempPor.get(c.id)?.temperatura ?? "frio") === "frio").length;
    const mes = d.p.inicio.toISOString().slice(0, 7) + "-01";
    const meta = Number(d.metas.find((x) => x.usuario_id === id && x.mes === mes)?.valor ?? 0);
    return { id, nome: m.nome ?? "Sem nome", leads: leads.length, ganhos: ganhos.length, perdidos: perdidos.length, valor, interacoes: ints.length, tarefas: tf.length, feitas, atrasadas, meusLeads: meusLeads.length, semContato, quentes, frios, meta };
  });
}

function mesesAte(ate: Date, n: number) {
  const out: string[] = [];
  const [a, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(new Date(ate.getTime() - 1)).split("-").map(Number);
  for (let k = n - 1; k >= 0; k--) { const t = new Date(Date.UTC(a, m - 1 - k, 1)); out.push(`${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-01`); }
  return out;
}
const mesRot = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export function montar(tipo: TipoRel, d: Dados): Tabela {
  const r = resumoPorVendedor(d);
  const tot = <K extends keyof (typeof r)[number]>(k: K) => r.reduce((s, x) => s + Number(x[k]), 0);
  switch (tipo) {
    case "vendas": return {
      titulo: "Vendas por vendedor", nota: "Negócios ganhos no período, pela data de fechamento.",
      colunas: ["Vendedor", "Vendas", "Valor vendido", "Ticket médio"],
      linhas: [...r].sort((a, b) => b.valor - a.valor).map((x) => [x.nome, x.ganhos, moeda(x.valor), x.ganhos ? moeda(x.valor / x.ganhos) : "—"]).concat([["Total", tot("ganhos"), moeda(tot("valor")), tot("ganhos") ? moeda(tot("valor") / tot("ganhos")) : "—"]]),
      grafico: [...r].sort((a, b) => b.valor - a.valor).map((x) => ({ nome: x.nome, valor: x.valor, texto: moeda(x.valor) })),
    };
    case "leads": {
      const mapa = new Map<string, { leads: number; ganhos: number }>();
      d.contatosPeriodo.forEach((c) => { const k = c.origem_id ?? SEM; const x = mapa.get(k) ?? { leads: 0, ganhos: 0 }; x.leads++; mapa.set(k, x); });
      const nomeO = (id: string) => (id === SEM ? "Sem origem" : d.origens.find((o) => o.id === id)?.nome ?? "Origem removida");
      const ls = [...mapa.entries()].sort((a, b) => b[1].leads - a[1].leads);
      return { titulo: "Leads por origem", nota: "Contatos cadastrados no período.", colunas: ["Origem", "Leads", "% do total"], linhas: ls.map(([k, v]) => [nomeO(k), v.leads, pctTxt(v.leads, d.contatosPeriodo.length)]), grafico: ls.map(([k, v]) => ({ nome: nomeO(k), valor: v.leads })) };
    }
    case "temperatura": return {
      titulo: "Leads quentes e frios por vendedor", nota: "Situação de hoje dos leads em aberto, pelo radar de interações. Sem contato = nunca houve interação registrada.",
      colunas: ["Vendedor", "Leads em aberto", "Quentes", "Frios", "Sem contato"],
      linhas: r.map((x) => [x.nome, x.meusLeads, x.quentes, x.frios, x.semContato]).concat([["Total", tot("meusLeads"), tot("quentes"), tot("frios"), tot("semContato")]]),
      grafico: r.map((x) => ({ nome: x.nome, valor: x.quentes, texto: `${x.quentes} quentes de ${x.meusLeads}` })),
    };
    case "conversao": return {
      titulo: "Conversão e assertividade", nota: "Conversão = vendas ÷ leads recebidos no período. Assertividade = vendas ÷ negócios fechados (ganhos + perdidos).",
      colunas: ["Vendedor", "Leads recebidos", "Vendas", "Perdidos", "Conversão", "Assertividade"],
      linhas: r.map((x) => [x.nome, x.leads, x.ganhos, x.perdidos, pctTxt(x.ganhos, x.leads), pctTxt(x.ganhos, x.ganhos + x.perdidos)]).concat([["Total", tot("leads"), tot("ganhos"), tot("perdidos"), pctTxt(tot("ganhos"), tot("leads")), pctTxt(tot("ganhos"), tot("ganhos") + tot("perdidos"))]]),
      grafico: r.map((x) => ({ nome: x.nome, valor: pct(x.ganhos, x.ganhos + x.perdidos), texto: pctTxt(x.ganhos, x.ganhos + x.perdidos) })),
    };
    case "perdas": {
      const mapa = new Map<string, number>();
      d.fechados.filter((n) => n.status === "perdido").forEach((n) => { const k = (n.motivo_perda ?? "").trim() || "Sem motivo informado"; mapa.set(k, (mapa.get(k) ?? 0) + 1); });
      const ls = [...mapa.entries()].sort((a, b) => b[1] - a[1]); const t = ls.reduce((s, x) => s + x[1], 0);
      return { titulo: "Motivos de perda", nota: "Negócios perdidos no período.", colunas: ["Motivo", "Negócios", "% do total"], linhas: ls.map(([k, v]) => [k, v, pctTxt(v, t)]), grafico: ls.map(([k, v]) => ({ nome: k, valor: v })) };
    }
    case "atividades": return {
      titulo: "Atividades por vendedor", nota: "Interações registradas e tarefas com data no período. Atrasada = tarefa vencida e não concluída.",
      colunas: ["Vendedor", "Interações", "Tarefas", "Concluídas", "Atrasadas", "% cumprido"],
      linhas: r.map((x) => [x.nome, x.interacoes, x.tarefas, x.feitas, x.atrasadas, pctTxt(x.feitas, x.tarefas)]).concat([["Total", tot("interacoes"), tot("tarefas"), tot("feitas"), tot("atrasadas"), pctTxt(tot("feitas"), tot("tarefas"))]]),
      grafico: r.map((x) => ({ nome: x.nome, valor: x.interacoes, texto: `${x.interacoes} interações` })),
    };
    case "metas": {
      const meses = mesesAte(d.p.fim, 6);
      const ids = new Set(d.equipe.map((m) => m.usuario_id));
      const linhas = meses.map((mes) => {
        const meta = d.metas.filter((x) => x.mes === mes && ids.has(x.usuario_id)).reduce((s, x) => s + Number(x.valor), 0);
        const vend = d.ganhos6.filter((n) => (n.fechado_em ?? "").slice(0, 7) === mes.slice(0, 7)).reduce((s, n) => s + Number(n.valor), 0);
        return { mes, meta, vend };
      });
      return { titulo: "Meta contra realizado, mês a mês", nota: "Últimos 6 meses da equipe selecionada (todos os vendedores, ou só o escolhido).", colunas: ["Mês", "Meta", "Vendido", "% da meta"], linhas: linhas.map((x) => [mesRot(x.mes), moeda(x.meta), moeda(x.vend), pctTxt(x.vend, x.meta)]), grafico: linhas.map((x) => ({ nome: mesRot(x.mes), valor: pct(x.vend, x.meta), texto: pctTxt(x.vend, x.meta) })) };
    }
    default: return {
      titulo: "Resumo da equipe", nota: "Visão geral do período por vendedor.",
      colunas: ["Vendedor", "Leads", "Vendas", "Valor vendido", "Conversão", "Interações", "Tarefas atrasadas"],
      linhas: r.map((x) => [x.nome, x.leads, x.ganhos, moeda(x.valor), pctTxt(x.ganhos, x.leads), x.interacoes, x.atrasadas]).concat([["Total", tot("leads"), tot("ganhos"), moeda(tot("valor")), pctTxt(tot("ganhos"), tot("leads")), tot("interacoes"), tot("atrasadas")]]),
      grafico: [...r].sort((a, b) => b.valor - a.valor).map((x) => ({ nome: x.nome, valor: x.valor, texto: moeda(x.valor) })),
    };
  }
}

export function csv(t: Tabela) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  return "\uFEFF" + [t.colunas, ...t.linhas].map((l) => l.map(esc).join(";")).join("\r\n");
}
