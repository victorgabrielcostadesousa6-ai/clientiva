import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { fimDeHoje, inicioDeHoje } from "@/lib/datas";
import { criarTarefa } from "./tarefas-actions";
import { TarefaItem } from "@/components/tarefa-item";
import Link from "next/link";
import { Temperatura, haQuanto } from "@/components/temperatura";

export default async function Hoje() {
  const { supabase, usuarioId, empresaNome, empresaId, ehAdmin } = await empresaAtual();
  if (!empresaId) {
    if (ehAdmin) redirect("/admin");
    return <p className="text-sm">Sua conta ainda não está vinculada a uma empresa. Peça um convite ao responsável.</p>;
  }
  const fim = fimDeHoje().toISOString();
  const inicio = inicioDeHoje().getTime();

  // Tela "Hoje" é pessoal: só tarefas em que o usuário é o responsável.
  const [{ data: abertas }, { data: feitas }, { data: contatos }] = await Promise.all([
    supabase.from("tarefas").select("id, titulo, data_hora, concluida, checklist, tempo_segundos, timer_inicio, contatos(nome)")
      .eq("responsavel_id", usuarioId).eq("concluida", false).order("data_hora").limit(300),
    supabase.from("tarefas").select("id, titulo, data_hora, concluida, checklist, tempo_segundos, timer_inicio, contatos(nome)")
      .eq("responsavel_id", usuarioId).eq("concluida", true).order("data_hora", { ascending: false }).limit(15),
    supabase.from("contatos").select("id, nome").order("nome"),
  ]);
  const mapa = (a: NonNullable<typeof abertas>) => a.map((t) => ({ ...t, contato: (t.contatos as unknown as { nome: string } | null)?.nome ?? null }));
  const lista = mapa(abertas ?? []);
  const atrasadas = lista.filter((t) => new Date(t.data_hora).getTime() < inicio);
  const hoje = lista.filter((t) => { const h = new Date(t.data_hora).getTime(); return h >= inicio && t.data_hora < fim; });
  const proximas = lista.filter((t) => t.data_hora >= fim);
  const concluidas = mapa(feitas ?? []);
  const caixa = "h-10 rounded-[9px] border border-linha bg-white px-3 text-sm outline-none focus:border-champanhe";
  const grupo = (titulo: string, itens: typeof lista, opts?: { atrasada?: boolean; vazio?: string }) =>
    (itens.length > 0 || opts?.vazio) && (
      <section className="mb-5 rounded-[13px] border border-linha bg-card p-[22px]">
        <h2 className="mb-1 text-base font-semibold">{titulo} · {itens.length}</h2>
        {itens.length === 0 ? <p className="mt-2 text-sm text-suave">{opts?.vazio}</p> : (
          <ul className="divide-y divide-linha">{itens.map((t) => <TarefaItem key={t.id} t={t} atrasada={opts?.atrasada} />)}</ul>
        )}
      </section>
    );

  // Radar: leads quentes (mais pontos primeiro) e contatos que estavam quentes/mornos e esfriaram
  const { data: quentes } = await supabase.from("contatos_radar").select("contato_id, pontos, ultimo_contato_em, temperatura").eq("temperatura", "quente").order("pontos", { ascending: false }).limit(5);
  const { data: nomesQuentes } = quentes?.length ? await supabase.from("contatos").select("id, nome").in("id", quentes.map((q) => q.contato_id)) : { data: [] };
  const nomeDe = new Map((nomesQuentes ?? []).map((c) => [c.id, c.nome]));

  return (
    <>
      <div className="mb-6">
        <h1 className="text-[29px] font-bold leading-tight">Hoje</h1>
        <p className="mt-1 text-suave first-letter:uppercase">{new Intl.DateTimeFormat("pt-BR", { dateStyle: "full", timeZone: "America/Cuiaba" }).format(new Date())} · {empresaNome}</p>
      </div>

      <form action={criarTarefa} className="mb-6 flex flex-wrap gap-2">
        <input name="titulo" required placeholder="Nova tarefa (ex.: ligar para o cliente)" className={`${caixa} min-w-64 flex-1`} />
        <input name="data_hora" type="datetime-local" required className={caixa} />
        <select name="contato_id" className={caixa}>
          <option value="">Sem contato</option>
          {contatos?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <button className="h-10 rounded-[9px] bg-champanhe px-5 text-sm font-semibold hover:opacity-90">Adicionar</button>
      </form>

      {!!quentes?.length && (
        <section className="mb-6 rounded-[14px] border border-linha bg-card p-4">
          <h2 className="mb-2 text-base font-semibold">Leads quentes: chame agora</h2>
          <ul className="divide-y divide-linha">
            {quentes.map((q) => (
              <li key={q.contato_id}><Link href={`/contatos/${q.contato_id}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-champanhe"><span className="font-medium">{nomeDe.get(q.contato_id) ?? "Contato"}</span><span className="flex items-center gap-2"><span className="text-xs text-suave">último contato {haQuanto(q.ultimo_contato_em)}</span><Temperatura valor={q.temperatura} /></span></Link></li>
            ))}
          </ul>
        </section>
      )}

      {grupo("Atrasadas", atrasadas, { atrasada: true })}
      {grupo("Para hoje", hoje, { vazio: "Nenhuma tarefa para hoje." })}
      {grupo("Próximas", proximas)}
      {grupo("Concluídas", concluidas)}
    </>
  );
}
