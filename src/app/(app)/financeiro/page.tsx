import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";
import * as a from "./actions";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";

export default async function Financeiro() {
  const { supabase, financeiro } = await empresaAtual();
  if (!financeiro) redirect("/voltar");
  const { data: lanc } = await supabase.from("lancamentos").select("id, tipo, descricao, categoria, valor, data, pago").order("data", { ascending: false }).limit(300);
  const mes = mesAtual().inicio.toISOString().slice(0, 7);
  const doMes = (lanc ?? []).filter((l) => l.data.startsWith(mes));
  const soma = (t: string, pago?: boolean) => doMes.filter((l) => l.tipo === t && (pago === undefined || l.pago === pago)).reduce((s, l) => s + Number(l.valor), 0);
  const receitas = soma("receita", true), despesas = soma("despesa", true);
  const aReceber = soma("receita", false), aPagar = soma("despesa", false);
  const card = (t: string, v: number, cor = "") => <div className="rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)] p-4"><p className="text-xs text-grafite/70">{t}</p><p className={`mt-1 text-2xl font-semibold tabular-nums ${cor}`}>{moeda(v)}</p></div>;
  return (
    <>
      <h1 className="mb-1 text-3xl font-semibold">Financeiro</h1>
      <p className="mb-6 text-sm text-grafite/70">Mês atual ({mes.split("-").reverse().join("/")})</p>
      <div className="mb-8 grid max-w-3xl gap-3 sm:grid-cols-3">
        {card("Receitas recebidas", receitas)}
        {card("Despesas pagas", despesas)}
        {card("Resultado", receitas - despesas, receitas - despesas < 0 ? "text-red-800/80" : "")}
        {card("A receber", aReceber)}
        {card("A pagar", aPagar)}
      </div>
      <h2 className="mb-2 text-base font-semibold">Novo lançamento</h2>
      <form action={a.adicionarLancamento} className="mb-8 flex max-w-3xl flex-wrap items-center gap-2">
        <select name="tipo" className={caixa}><option value="receita">Receita</option><option value="despesa">Despesa</option></select>
        <input name="descricao" required placeholder="Descrição" className={`${caixa} min-w-40 flex-1`} />
        <input name="categoria" placeholder="Categoria" className={`${caixa} w-32`} />
        <input name="valor" required placeholder="Valor (R$)" className={`${caixa} w-28`} />
        <input name="data" type="date" className={caixa} />
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="pago" defaultChecked /> Pago</label>
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Adicionar</button>
      </form>
      <h2 className="mb-2 text-base font-semibold">Lançamentos</h2>
      {!lanc?.length ? <p className="text-sm text-grafite/70">Nenhum lançamento ainda.</p> : (
        <ul className="max-w-3xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
          {lanc.map((l) => (
            <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <span><span className="font-medium">{l.descricao}</span> <span className="text-grafite/70">· {l.categoria ?? "sem categoria"} · {l.data.split("-").reverse().join("/")}</span></span>
              <span className="flex items-center gap-3">
                <span className={l.tipo === "despesa" ? "text-red-800/80" : "text-bronze"}>{l.tipo === "despesa" ? "−" : "+"}{moeda(Number(l.valor))}</span>
                <form action={a.alternarPago.bind(null, l.id, l.pago)}><button className="text-xs text-bronze underline">{l.pago ? "pago" : "pendente"}</button></form>
                <form action={a.apagarLancamento.bind(null, l.id)}><button className="text-xs text-red-800/80 underline">apagar</button></form>
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
