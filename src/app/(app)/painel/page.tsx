import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Cartao({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="rounded-xl border border-linha border-t-2 border-t-champanhe bg-white p-5 shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
      <p className="text-sm text-grafite/70">{titulo}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-grafite/70">{detalhe}</p>}
    </div>
  );
}

export default async function Painel({ searchParams }: { searchParams: Promise<{ vendedor?: string }> }) {
  const { vendedor = "" } = await searchParams;
  const { supabase, papel, usuarioId } = await empresaAtual();
  const veTudo = papel === "dono" || papel === "gestor";
  // Vendedor só enxerga o que é dele (o RLS também garante isso no banco).
  const filtro = veTudo ? vendedor : usuarioId;
  const { inicio, fim, nome } = mesAtual();

  const [{ data: membros }, { data: etapas }] = await Promise.all([
    supabase.from("membros").select("usuario_id, nome, papel").order("nome"),
    supabase.from("etapas_funil").select("id, nome, tipo").order("ordem"),
  ]);

  let qn = supabase.from("negocios").select("valor, status, etapa_id, fechado_em").limit(5000);
  let qc = supabase.from("contatos").select("id", { count: "exact", head: true })
    .gte("criado_em", inicio.toISOString()).lt("criado_em", fim.toISOString());
  if (filtro) { qn = qn.eq("responsavel_id", filtro); qc = qc.eq("responsavel_id", filtro); }
  const [{ data: negocios }, { count: leads }] = await Promise.all([qn, qc]);

  const noMes = (d: string | null) => !!d && new Date(d) >= inicio && new Date(d) < fim;
  const ganhos = (negocios ?? []).filter((n) => n.status === "ganho" && noMes(n.fechado_em));
  const perdidos = (negocios ?? []).filter((n) => n.status === "perdido" && noMes(n.fechado_em));
  const vendido = ganhos.reduce((s, n) => s + Number(n.valor), 0);
  const fechados = ganhos.length + perdidos.length;
  const conversao = fechados ? Math.round((ganhos.length / fechados) * 100) : 0;

  const abertas = (etapas ?? []).filter((e) => e.tipo === "aberta").map((e) => {
    const itens = (negocios ?? []).filter((n) => n.status === "aberto" && n.etapa_id === e.id);
    return { nome: e.nome, qtd: itens.length, total: itens.reduce((s, n) => s + Number(n.valor), 0) };
  });
  const maior = Math.max(1, ...abertas.map((a) => a.total));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Painel</h1>
          <p className="text-sm capitalize text-bronze">{nome}</p>
        </div>
        {veTudo && (
          <form className="flex gap-2">
            <select name="vendedor" defaultValue={vendedor} className="rounded-lg border border-linha bg-white px-3 py-2 text-sm">
              <option value="">Toda a equipe</option>
              {membros?.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nome ?? m.papel}</option>)}
            </select>
            <button className="rounded-lg border border-champanhe px-4 py-2 text-sm text-bronze">Filtrar</button>
            {vendedor && <Link href="/painel" className="self-center text-sm text-bronze underline">Limpar</Link>}
          </form>
        )}
      </div>

      <div className="mb-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cartao titulo="Vendido no mês" valor={moeda(vendido)} detalhe={`${ganhos.length} negócio(s) ganho(s)`} />
        <Cartao titulo="Leads novos no mês" valor={String(leads ?? 0)} />
        <Cartao titulo="Conversão" valor={`${conversao}%`} detalhe={fechados ? `${ganhos.length} ganhos de ${fechados} fechados` : "Sem negócios fechados no mês"} />
        <Cartao titulo="Em aberto no funil" valor={moeda(abertas.reduce((s, a) => s + a.total, 0))} detalhe={`${abertas.reduce((s, a) => s + a.qtd, 0)} negócio(s)`} />
      </div>

      <h2 className="mb-3 text-base font-semibold">Valor por etapa</h2>
      <ul className="max-w-2xl space-y-3">
        {abertas.map((a) => (
          <li key={a.nome}>
            <div className="mb-1 flex justify-between text-sm"><span>{a.nome} ({a.qtd})</span><span className="text-bronze">{moeda(a.total)}</span></div>
            <div className="h-2 rounded-full bg-areia"><div className="h-2 rounded-full bg-champanhe" style={{ width: `${(a.total / maior) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
