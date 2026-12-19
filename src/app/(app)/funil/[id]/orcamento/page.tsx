import { redirect } from "next/navigation";
import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { BotaoImprimir } from "@/components/botao-imprimir";
import { gerarOrcamento, adicionarItemOrc, removerItemOrc, salvarOrcamento } from "./actions";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";

export default async function Orcamento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, empresaNome } = await empresaAtual();
  const { data: n } = await supabase.from("negocios").select("id, titulo, contatos(nome, email, telefone, organizacoes(nome))").eq("id", id).maybeSingle();
  if (!n) redirect("/funil?aviso=nao-encontrado");
  const { data: o } = await supabase.from("orcamentos").select("id, numero, validade, desconto, observacoes, criado_em").eq("negocio_id", id).maybeSingle();
  if (!o) {
    return (
      <>
        <Link href={`/funil/${id}`} className="text-sm text-bronze underline">← Negócio</Link>
        <h1 className="mb-3 mt-2 text-[29px] font-bold">Orçamento</h1>
        <p className="mb-4 text-suave">Este negócio ainda não tem orçamento. Vamos montar um com o produto e o valor do negócio.</p>
        <form action={gerarOrcamento.bind(null, id)}><button className="h-10 rounded-[9px] bg-champanhe px-4 text-[13px] font-semibold hover:opacity-90">Gerar orçamento</button></form>
      </>
    );
  }
  const { data: itens } = await supabase.from("orcamento_itens").select("id, descricao, quantidade, valor_unit").eq("orcamento_id", o.id).order("id");
  const subtotal = (itens ?? []).reduce((s, i) => s + Number(i.quantidade) * Number(i.valor_unit), 0);
  const total = Math.max(0, subtotal - Number(o.desconto));
  const c = n.contatos as unknown as { nome: string; email: string | null; telefone: string | null; organizacoes?: { nome: string } | null } | null;
  const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba" }).format(new Date(o.criado_em));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/funil/${id}`} className="text-sm text-bronze underline">← Negócio</Link>
        <BotaoImprimir />
      </div>
      <article className="max-w-3xl rounded-[13px] border border-linha bg-card p-8 print:border-0 print:p-0">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-linha pb-4">
          <div><h1 className="text-2xl font-bold">{empresaNome}</h1><p className="text-sm text-suave">Orçamento nº {String(o.numero).padStart(4, "0")} · {data}</p></div>
          {o.validade && <p className="text-sm">Válido até <b>{new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(o.validade))}</b></p>}
        </header>
        <p className="mb-1 text-sm text-suave">Para</p>
        <p className="mb-6 text-sm"><b>{c?.nome}</b>{c?.organizacoes?.nome ? ` · ${c.organizacoes.nome}` : ""}{c?.email ? ` · ${c.email}` : ""}{c?.telefone ? ` · ${c.telefone}` : ""}</p>
        <table className="mb-4 w-full text-left text-sm">
          <thead className="text-xs text-suave"><tr><th className="py-2 font-medium">Descrição</th><th className="py-2 font-medium">Qtd.</th><th className="py-2 font-medium">Valor unit.</th><th className="py-2 text-right font-medium">Total</th><th className="print:hidden" /></tr></thead>
          <tbody>
            {itens?.map((i) => (
              <tr key={i.id} className="border-t border-linha">
                <td className="py-2.5">{i.descricao}</td><td className="py-2.5 tabular-nums">{Number(i.quantidade)}</td>
                <td className="py-2.5 tabular-nums">{moeda(Number(i.valor_unit))}</td><td className="py-2.5 text-right tabular-nums">{moeda(Number(i.quantidade) * Number(i.valor_unit))}</td>
                <td className="py-2.5 text-right print:hidden"><form action={removerItemOrc.bind(null, id, i.id)}><button className="text-xs text-suave underline">remover</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto max-w-xs space-y-1 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{moeda(subtotal)}</span></p>
          {Number(o.desconto) > 0 && <p className="flex justify-between"><span>Desconto</span><span className="tabular-nums">- {moeda(Number(o.desconto))}</span></p>}
          <p className="flex justify-between border-t border-linha pt-2 text-lg font-bold"><span>Total</span><span className="tabular-nums">{moeda(total)}</span></p>
        </div>
        {o.observacoes && <p className="mt-6 whitespace-pre-line text-sm text-suave">{o.observacoes}</p>}
      </article>
      <div className="mt-6 max-w-3xl space-y-4 print:hidden">
        <form action={adicionarItemOrc.bind(null, id, o.id)} className="flex flex-wrap items-end gap-2 rounded-[13px] border border-linha bg-card p-4">
          <label className="text-xs text-suave">Descrição<input name="descricao" required maxLength={200} className={`${caixa} mt-1 block w-64`} /></label>
          <label className="text-xs text-suave">Qtd.<input name="quantidade" defaultValue="1" inputMode="decimal" className={`${caixa} mt-1 block w-20`} /></label>
          <label className="text-xs text-suave">Valor unit. (R$)<input name="valor_unit" inputMode="decimal" placeholder="0,00" className={`${caixa} mt-1 block w-32`} /></label>
          <button className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Adicionar item</button>
        </form>
        <form action={salvarOrcamento.bind(null, id, o.id)} className="flex flex-wrap items-end gap-2 rounded-[13px] border border-linha bg-card p-4">
          <label className="text-xs text-suave">Validade<input name="validade" type="date" defaultValue={o.validade ?? ""} className={`${caixa} mt-1 block`} /></label>
          <label className="text-xs text-suave">Desconto (R$)<input name="desconto" inputMode="decimal" defaultValue={Number(o.desconto) ? String(o.desconto).replace(".", ",") : ""} className={`${caixa} mt-1 block w-32`} /></label>
          <label className="min-w-64 flex-1 text-xs text-suave">Observações<input name="observacoes" maxLength={1000} defaultValue={o.observacoes ?? ""} className={`${caixa} mt-1 block w-full`} /></label>
          <button className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Salvar</button>
        </form>
      </div>
    </>
  );
}
