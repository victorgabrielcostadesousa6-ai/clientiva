import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { fimDeHoje, inicioDeHoje } from "@/lib/datas";
import { criarTarefa } from "./tarefas-actions";
import { TarefaItem } from "@/components/tarefa-item";

export default async function Hoje() {
  const { supabase, usuarioId, empresaNome, empresaId, ehAdmin } = await empresaAtual();
  if (!empresaId) {
    if (ehAdmin) redirect("/admin");
    return <p className="text-sm">Sua conta ainda não está vinculada a uma empresa. Peça um convite ao responsável.</p>;
  }
  const fim = fimDeHoje().toISOString();
  const inicio = inicioDeHoje().getTime();

  // Tela "Hoje" é pessoal: só tarefas em que o usuário é o responsável.
  const { data: abertas } = await supabase
    .from("tarefas").select("id, titulo, data_hora, concluida, contatos(nome)")
    .eq("responsavel_id", usuarioId).eq("concluida", false).lt("data_hora", fim).order("data_hora");
  const { data: contatos } = await supabase.from("contatos").select("id, nome").order("nome");

  const lista = (abertas ?? []).map((t) => ({ ...t, contato: (t.contatos as unknown as { nome: string } | null)?.nome ?? null }));
  const atrasadas = lista.filter((t) => new Date(t.data_hora).getTime() < inicio);
  const hoje = lista.filter((t) => new Date(t.data_hora).getTime() >= inicio);
  const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";

  return (
    <>
      <h1 className="text-3xl font-semibold">Hoje</h1>
      <p className="mb-6 mt-1 text-sm text-bronze">{empresaNome}</p>

      <form action={criarTarefa} className="mb-8 flex flex-wrap gap-2">
        <input name="titulo" required placeholder="Nova tarefa (ex.: ligar para o cliente)" className={`${caixa} min-w-64 flex-1`} />
        <input name="data_hora" type="datetime-local" required className={caixa} />
        <select name="contato_id" className={caixa}>
          <option value="">Sem contato</option>
          {contatos?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Adicionar</button>
      </form>

      {atrasadas.length > 0 && (
        <>
          <h2 className="mb-2 text-base font-semibold">Atrasadas</h2>
          <ul className="mb-8 divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
            {atrasadas.map((t) => <TarefaItem key={t.id} t={t} atrasada />)}
          </ul>
        </>
      )}
      <h2 className="mb-2 text-base font-semibold">Para hoje</h2>
      {hoje.length === 0 ? (
        <p className="text-sm text-grafite/70">Nada pendente para hoje.</p>
      ) : (
        <ul className="divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
          {hoje.map((t) => <TarefaItem key={t.id} t={t} />)}
        </ul>
      )}
    </>
  );
}
