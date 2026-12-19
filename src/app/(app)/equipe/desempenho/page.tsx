import Link from "next/link";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { carregar, resumoPorVendedor, moeda } from "@/lib/relatorios";

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export default async function Desempenho() {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) redirect("/voltar");
  const d = await carregar(supabase);
  const r = resumoPorVendedor(d);
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Cuiaba" }).format(d.p.inicio);
  const card = "rounded-[13px] border border-linha bg-card p-4";
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Desempenho da equipe</h1>
      <p className="mb-5 mt-1 first-letter:uppercase text-suave">{mes}</p>
      <ul className="space-y-3">
        {r.map((x) => {
          const alertas = [x.atrasadas > 0 && `${x.atrasadas} tarefa(s) atrasada(s)`, x.semContato > 0 && `${x.semContato} lead(s) sem nenhum contato`].filter(Boolean) as string[];
          return (
            <li key={x.id} className={card}>
              <div className="flex flex-wrap items-center gap-3">
                <b className="text-base">{x.nome}</b>
                <span className={`rounded-md px-2 py-0.5 text-xs ${alertas.length ? "bg-areia text-red-800" : "bg-areia"}`}>{alertas.length ? alertas.join(" · ") : "Em dia"}</span>
                <Link href={`/relatorios?tipo=resumo&v=${x.id}`} className="ml-auto text-sm text-bronze underline">Relatório deste vendedor</Link>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-suave">Leads recebidos</dt><dd className="font-semibold tabular-nums">{x.leads}</dd></div>
                <div><dt className="text-xs text-suave">Vendas</dt><dd className="font-semibold tabular-nums">{x.ganhos} · {moeda(x.valor)}</dd></div>
                <div><dt className="text-xs text-suave">Contatos feitos (interações)</dt><dd className="font-semibold tabular-nums">{x.interacoes}</dd></div>
                <div><dt className="text-xs text-suave">Tarefas cumpridas</dt><dd className="font-semibold tabular-nums">{x.feitas} de {x.tarefas}</dd></div>
                <div><dt className="text-xs text-suave">Leads quentes / frios</dt><dd className="font-semibold tabular-nums">{x.quentes} / {x.frios}</dd></div>
                <div><dt className="text-xs text-suave">Conversão</dt><dd className="font-semibold tabular-nums">{pct(x.ganhos, x.leads)}%</dd></div>
                <div className="col-span-2">
                  <dt className="text-xs text-suave">Meta do mês</dt>
                  <dd>{x.meta > 0 ? (<><span className="block h-2 rounded-full bg-areia"><span className="block h-2 rounded-full bg-champanhe" style={{ width: `${Math.min(100, pct(x.valor, x.meta))}%` }} /></span><span className="text-xs text-suave">{pct(x.valor, x.meta)}% de {moeda(x.meta)}</span></>) : <Link href="/metas/cadastro" className="text-bronze underline">Definir meta</Link>}</dd>
                </div>
              </dl>
            </li>
          );
        })}
        {!r.length && <li className="text-sm text-suave">Nenhum vendedor cadastrado ainda.</li>}
      </ul>
    </>
  );
}
