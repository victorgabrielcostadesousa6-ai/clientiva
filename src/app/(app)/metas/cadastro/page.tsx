import Link from "next/link";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";
import { salvarMetas, copiarMesAnterior, aplicarPadrao, salvarNivel, excluirNivel, niveisPadrao } from "./actions";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const val = (n: number) => (n ? n.toFixed(2).replace(".", ",") : "");
const vizinho = (mes: string, d: number) => { const [a, m] = mes.split("-").map(Number); const t = new Date(Date.UTC(a, m - 1 + d, 1)); return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`; };

export default async function CadastroMetas({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { mes: mesQ } = await searchParams;
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) redirect("/voltar");
  const padrao = mesAtual().inicio.toISOString().slice(0, 7);
  const mes = mesQ && /^\d{4}-\d{2}$/.test(mesQ) ? mesQ : padrao;
  const nomeMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-01T00:00:00Z`));
  const [{ data: membros }, { data: niveis }, { data: metas }, { data: antes }] = await Promise.all([
    supabase.from("membros").select("usuario_id, nome, nivel_id").eq("empresa_id", empresaId).eq("papel", "vendedor").order("nome"),
    supabase.from("niveis_vendedor").select("id, nome, meta_padrao").order("ordem").order("nome"),
    supabase.from("metas").select("usuario_id, valor").eq("mes", `${mes}-01`),
    supabase.from("metas").select("usuario_id, valor").eq("mes", `${vizinho(mes, -1)}-01`),
  ]);
  const metaDe = (id: string) => Number(metas?.find((m) => m.usuario_id === id)?.valor ?? 0);
  const antesDe = (id: string) => Number(antes?.find((m) => m.usuario_id === id)?.valor ?? 0);
  const total = (membros ?? []).reduce((s, m) => s + metaDe(m.usuario_id), 0);
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  const btn = "h-9 rounded-[9px] border border-linha bg-white px-3 text-[13px] font-semibold hover:bg-areia";
  const card = "rounded-[13px] border border-linha bg-card p-4 sm:p-5";
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Cadastro de metas</h1>
      <p className="mb-5 mt-1 max-w-2xl text-suave">Defina a meta de cada vendedor para o mês. Todo mês começa sem meta: copie a do mês anterior ou use o padrão do nível.</p>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link href={`/metas/cadastro?mes=${vizinho(mes, -1)}`} className={btn + " grid place-items-center"}>‹ Mês anterior</Link>
        <b className="min-w-36 text-center first-letter:uppercase">{nomeMes}</b>
        <Link href={`/metas/cadastro?mes=${vizinho(mes, 1)}`} className={btn + " grid place-items-center"}>Próximo mês ›</Link>
        {mes !== padrao && <Link href="/metas/cadastro" className="text-sm text-bronze underline">Voltar ao mês atual</Link>}
        <Link href="/relatorios?tipo=metas" className="ml-auto text-sm text-bronze underline">Ver histórico de metas</Link>
      </div>

      <form className={`${card} mb-6`}>
        <input type="hidden" name="mes" value={mes} />
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Metas de {nomeMes}</h2>
          <span className="text-sm text-suave">Meta da loja: <b className="text-grafite tabular-nums">{moeda(total)}</b></span>
        </div>
        <div className="space-y-2">
          {(membros ?? []).map((m) => (
            <div key={m.usuario_id} className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-linha pb-2 text-sm last:border-0">
              <b className="min-w-32 flex-1">{m.nome ?? "Sem nome"}</b>
              <select name={`nivel_${m.usuario_id}`} defaultValue={m.nivel_id ?? ""} className={caixa} aria-label={`Nível de ${m.nome ?? "vendedor"}`}>
                <option value="">Sem nível</option>
                {niveis?.map((n) => <option key={n.id} value={n.id}>{n.nome}</option>)}
              </select>
              <input name={`meta_${m.usuario_id}`} inputMode="decimal" defaultValue={val(metaDe(m.usuario_id))} placeholder="Meta em R$" className={`${caixa} w-36`} aria-label={`Meta de ${m.nome ?? "vendedor"}`} />
              <span className="w-40 text-xs text-suave">{antesDe(m.usuario_id) ? `mês anterior: ${moeda(antesDe(m.usuario_id))}` : ""}</span>
            </div>
          ))}
          {!membros?.length && <p className="text-sm text-suave">Nenhum vendedor ainda. Cadastre em <Link href="/vendedores" className="text-bronze underline">Vendedores</Link>.</p>}
        </div>
        {!!membros?.length && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button formAction={salvarMetas} className="h-9 rounded-[9px] bg-champanhe px-4 text-[13px] font-semibold text-white hover:opacity-90">Salvar metas e níveis</button>
            <button formAction={copiarMesAnterior} className={btn}>Copiar metas do mês anterior</button>
            <button formAction={aplicarPadrao} className={btn}>Usar meta padrão do nível</button>
          </div>
        )}
        <p className="mt-2 text-xs text-suave">Copiar e usar o padrão preenchem só quem ainda está sem meta no mês. Salve antes se tiver digitado algo.</p>
      </form>

      <section className={card}>
        <h2 className="mb-1 text-base font-semibold">Níveis de vendedor</h2>
        <p className="mb-3 text-sm text-suave">Cada nível tem uma meta padrão mensal. Depois é só escolher o nível de cada vendedor acima.</p>
        <ul className="space-y-2">
          {niveis?.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center gap-2">
              <form action={salvarNivel} className="flex flex-wrap items-center gap-2">
                <input type="hidden" name="id" value={n.id} />
                <input name="nome" defaultValue={n.nome} maxLength={40} className={`${caixa} w-40`} aria-label="Nome do nível" />
                <input name="meta_padrao" inputMode="decimal" defaultValue={val(Number(n.meta_padrao))} placeholder="Meta padrão R$" className={`${caixa} w-36`} aria-label="Meta padrão" />
                <button className="text-xs text-bronze underline">salvar</button>
              </form>
              <form action={excluirNivel.bind(null, n.id)}><button className="text-xs text-red-700 underline">excluir</button></form>
            </li>
          ))}
        </ul>
        <form action={salvarNivel} className="mt-3 flex flex-wrap items-center gap-2 border-t border-linha pt-3">
          <input name="nome" required maxLength={40} placeholder="Novo nível (ex.: Sênior)" className={`${caixa} w-48`} />
          <input name="meta_padrao" inputMode="decimal" placeholder="Meta padrão R$" className={`${caixa} w-36`} />
          <button className={btn}>Adicionar nível</button>
        </form>
        {!niveis?.length && <form action={niveisPadrao} className="mt-3"><button className="text-sm text-bronze underline">Criar Júnior, Pleno e Sênior</button></form>}
      </section>
    </>
  );
}
