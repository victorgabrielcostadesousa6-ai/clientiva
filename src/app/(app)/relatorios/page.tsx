import Link from "next/link";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { TIPOS, carregar, montar, type TipoRel } from "@/lib/relatorios";
import { BotaoImprimir } from "@/components/botao-imprimir";

export default async function Relatorios({ searchParams }: { searchParams: Promise<{ tipo?: string; de?: string; ate?: string; v?: string }> }) {
  const q = await searchParams;
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) redirect("/voltar");
  const tipo = (TIPOS.find((t) => t.id === q.tipo)?.id ?? "resumo") as TipoRel;
  const d = await carregar(supabase, q.de, q.ate, q.v || undefined);
  const { data: todos } = await supabase.from("membros").select("usuario_id, nome").order("nome");
  const t = montar(tipo, d);
  const max = Math.max(1, ...(t.grafico ?? []).map((g) => g.valor));
  const qs = (x: Partial<Record<string, string>>) => new URLSearchParams(Object.entries({ tipo, de: d.p.de, ate: d.p.ate, v: q.v ?? "", ...x }).filter(([, v]) => v) as [string, string][]).toString();
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  const BR = (s: string) => s.split("-").reverse().join("/");
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Relatórios</h1>
      <p className="mb-5 mt-1 max-w-2xl text-suave">Escolha o relatório, o período e, se quiser, um vendedor. Dá para baixar em planilha ou salvar em PDF.</p>

      <nav data-nao-imprimir className="mb-4 flex flex-wrap gap-2" aria-label="Tipos de relatório">
        {TIPOS.map((x) => (
          <Link key={x.id} href={`/relatorios?${qs({ tipo: x.id })}`} aria-current={x.id === tipo ? "page" : undefined}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium ${x.id === tipo ? "border-transparent bg-champanhe text-white" : "border-linha bg-white hover:bg-areia"}`}>{x.nome}</Link>
        ))}
      </nav>

      <form data-nao-imprimir className="mb-5 flex flex-wrap items-end gap-3">
        <input type="hidden" name="tipo" value={tipo} />
        <label className="text-xs text-suave">De<input type="date" name="de" defaultValue={d.p.de} className={`${caixa} mt-1 block`} /></label>
        <label className="text-xs text-suave">Até<input type="date" name="ate" defaultValue={d.p.ate} className={`${caixa} mt-1 block`} /></label>
        <label className="text-xs text-suave">Vendedor
          <select name="v" defaultValue={q.v ?? ""} className={`${caixa} mt-1 block`}><option value="">Toda a equipe</option>{todos?.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nome ?? "Sem nome"}</option>)}</select>
        </label>
        <button className="h-9 rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia">Aplicar</button>
        <a href={`/exportar/relatorio?${qs({})}`} className="grid h-9 place-items-center rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia">Baixar planilha (CSV)</a>
        <BotaoImprimir className="h-9 rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia" />
      </form>

      <section className="rounded-[13px] border border-linha bg-card p-4 sm:p-5">
        <h2 className="text-lg font-semibold">{t.titulo}</h2>
        <p className="mb-4 text-sm text-suave">{BR(d.p.de)} a {BR(d.p.ate)}{q.v ? ` · ${d.nomes.get(q.v) ?? ""}` : ""}{t.nota ? `. ${t.nota}` : ""}</p>

        {t.grafico && t.grafico.length > 0 && (
          <ul className="mb-5 space-y-2" aria-label="Gráfico">
            {t.grafico.map((g, i) => (
              <li key={i} className="grid grid-cols-[minmax(80px,160px)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate">{g.nome}</span>
                <span className="h-3 rounded-full bg-areia"><span className="block h-3 rounded-full bg-champanhe" style={{ width: `${Math.max(g.valor > 0 ? 2 : 0, (g.valor / max) * 100)}%` }} /></span>
                <span className="tabular-nums text-xs text-suave">{g.texto ?? g.valor}</span>
              </li>
            ))}
          </ul>
        )}

        {t.linhas.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-linha text-xs text-suave">{t.colunas.map((c, i) => <th key={i} className={`py-2 pr-4 font-medium ${i ? "text-right" : ""}`}>{c}</th>)}</tr></thead>
              <tbody>{t.linhas.map((l, i) => <tr key={i} className={`border-b border-linha last:border-0 ${l[0] === "Total" ? "font-semibold" : ""}`}>{l.map((c, j) => <td key={j} className={`py-2 pr-4 tabular-nums ${j ? "text-right" : ""}`}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        ) : <p className="text-sm text-suave">Nada para mostrar neste período. Tente ampliar as datas.</p>}
      </section>
    </>
  );
}
