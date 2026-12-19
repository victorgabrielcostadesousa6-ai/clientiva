import Link from "next/link";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { inicioDeHoje } from "@/lib/datas";

const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function TarefasDaEquipe({ searchParams }: { searchParams: Promise<{ resp?: string }> }) {
  const { resp = "" } = await searchParams;
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono" && papel !== "gestor") redirect("/voltar");
  let q = supabase.from("tarefas").select("id, titulo, data_hora, responsavel_id, contato_id, contatos(nome)").eq("concluida", false).order("data_hora").limit(500);
  if (resp) q = q.eq("responsavel_id", resp);
  const [{ data: tarefas }, { data: membros }] = await Promise.all([q, supabase.from("membros").select("usuario_id, nome, papel").order("nome")]);
  const desde = new Date(Date.now() - 30 * 86400000).toISOString();
  const { data: feitas } = await supabase.from("tarefas").select("responsavel_id, data_hora, concluida_em, tempo_segundos").eq("concluida", true).gte("concluida_em", desde).limit(5000);
  const nomes = new Map((membros ?? []).map((m) => [m.usuario_id, m.nome ?? m.papel]));
  const hoje = inicioDeHoje().getTime();
  const lista = tarefas ?? [];
  const atrasadas = lista.filter((t) => new Date(t.data_hora).getTime() < hoje);
  const porPessoa = new Map<string, { atrasadas: number; abertas: number }>();
  lista.forEach((t) => { const k = t.responsavel_id ?? "-"; const x = porPessoa.get(k) ?? { atrasadas: 0, abertas: 0 }; x.abertas++; if (new Date(t.data_hora).getTime() < hoje) x.atrasadas++; porPessoa.set(k, x); });
  const efic = new Map<string, { feitas: number; noPrazo: number; segundos: number }>();
  (feitas ?? []).forEach((t) => {
    const k = t.responsavel_id ?? "-"; const x = efic.get(k) ?? { feitas: 0, noPrazo: 0, segundos: 0 };
    x.feitas++; x.segundos += t.tempo_segundos ?? 0;
    if (t.concluida_em && new Date(t.concluida_em).getTime() <= new Date(t.data_hora).getTime() + 86400000) x.noPrazo++;
    efic.set(k, x);
  });
  const pessoas = [...new Set([...efic.keys(), ...porPessoa.keys()])];
  const horas = (sg: number) => (sg >= 3600 ? `${(sg / 3600).toFixed(1).replace(".", ",")} h` : `${Math.round(sg / 60)} min`);
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[29px] font-bold leading-tight">Tarefas da equipe</h1><p className="mt-1 text-suave">{lista.length} em aberto, {atrasadas.length} atrasada(s).</p></div>
        <form className="flex gap-2">
          <select name="resp" defaultValue={resp} className="h-10 rounded-[9px] border border-linha bg-white px-3 text-sm"><option value="">Toda a equipe</option>{membros?.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nome ?? m.papel}</option>)}</select>
          <button className="h-10 rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia">Filtrar</button>
        </form>
      </div>
      {!resp && porPessoa.size > 0 && (
        <div className="mb-6 flex flex-wrap gap-3">
          {[...porPessoa.entries()].map(([id, x]) => (
            <Link key={id} href={`/equipe?resp=${id}`} className="rounded-[13px] border border-linha bg-card px-4 py-3 text-sm hover:bg-areia/60">
              <b>{nomes.get(id) ?? "Sem responsável"}</b>
              <span className="mt-0.5 block text-xs text-suave">{x.abertas} em aberto{x.atrasadas > 0 && <b className="text-[#c0463f]"> · {x.atrasadas} atrasada(s)</b>}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="overflow-x-auto rounded-[13px] border border-linha bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-areia/60 text-xs text-suave"><tr>{["Tarefa", "Contato", "Responsável", "Prazo"].map((h) => <th key={h} className="px-[18px] py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {lista.map((t) => {
              const atras = new Date(t.data_hora).getTime() < hoje;
              return (
                <tr key={t.id} className="border-t border-linha">
                  <td className="px-[18px] py-3 font-medium">{t.titulo}</td>
                  <td className="px-[18px] py-3 text-suave">{t.contato_id ? <Link href={`/contatos/${t.contato_id}`} className="hover:underline">{(t.contatos as unknown as { nome: string } | null)?.nome}</Link> : "-"}</td>
                  <td className="px-[18px] py-3">{nomes.get(t.responsavel_id ?? "") ?? "-"}</td>
                  <td className={`whitespace-nowrap px-[18px] py-3 tabular-nums ${atras ? "font-semibold text-[#c0463f]" : ""}`}>{quando(t.data_hora)}{atras && " · atrasada"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!lista.length && <p className="p-6 text-sm text-suave">Nenhuma tarefa em aberto. Equipe em dia.</p>}
      </div>
      {!resp && pessoas.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-base font-semibold">Eficiência da equipe (últimos 30 dias)</h2>
          <div className="max-w-3xl overflow-x-auto rounded-[13px] border border-linha bg-card">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="bg-areia/60 text-xs text-suave"><tr>{["Pessoa", "Concluídas", "No prazo", "Em aberto", "Atrasadas", "Tempo cronometrado"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {pessoas.map((id) => {
                  const e = efic.get(id) ?? { feitas: 0, noPrazo: 0, segundos: 0 }; const a = porPessoa.get(id) ?? { abertas: 0, atrasadas: 0 };
                  return (
                    <tr key={id} className="border-t border-linha">
                      <td className="px-4 py-2.5 font-medium">{nomes.get(id) ?? "Sem responsável"}</td>
                      <td className="px-4 py-2.5 tabular-nums">{e.feitas}</td>
                      <td className="px-4 py-2.5 tabular-nums">{e.feitas ? `${Math.round((e.noPrazo / e.feitas) * 100)}%` : "-"}</td>
                      <td className="px-4 py-2.5 tabular-nums">{a.abertas}</td>
                      <td className="px-4 py-2.5 tabular-nums">{a.atrasadas}</td>
                      <td className="px-4 py-2.5 tabular-nums">{e.segundos ? horas(e.segundos) : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
