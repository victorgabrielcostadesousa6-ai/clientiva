import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pctDe = (a: number, b: number) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);

function Barra({ vendido, meta }: { vendido: number; meta: number }) {
  return (
    <>
      <div className="h-2.5 rounded-full bg-areia"><div className="h-2.5 rounded-full bg-champanhe" style={{ width: `${pctDe(vendido, meta)}%` }} /></div>
      <p className="mt-1.5 text-xs text-suave">{meta > 0 ? (vendido >= meta ? "Meta batida. Parabéns!" : `${pctDe(vendido, meta)}% · faltam ${moeda(meta - vendido)}`) : "Meta ainda não definida"}</p>
    </>
  );
}

export default async function Metas() {
  const { supabase, usuarioId, empresaId, papel } = await empresaAtual();
  if (!empresaId) redirect("/");
  const gerencia = papel === "dono" || papel === "gestor";
  const { inicio, fim, nome } = mesAtual();
  const mesISO = inicio.toISOString().slice(0, 7) + "-01";
  const [{ data: total }, { data: metas }, { data: ganhos }, { data: membros }] = await Promise.all([
    supabase.rpc("total_vendido_loja", { p_empresa: empresaId, p_inicio: inicio.toISOString(), p_fim: fim.toISOString() }),
    supabase.from("metas").select("usuario_id, valor").eq("mes", mesISO),
    // O banco já limita o vendedor aos próprios negócios
    supabase.from("negocios").select("responsavel_id, valor").eq("status", "ganho").gte("fechado_em", inicio.toISOString()).lt("fechado_em", fim.toISOString()).limit(5000),
    gerencia ? supabase.from("membros").select("usuario_id, nome, papel").order("nome") : Promise.resolve({ data: [] as { usuario_id: string; nome: string | null; papel: string }[] }),
  ]);
  const vendidoLoja = Number(total ?? 0);
  const vendidoDe = (id: string) => (ganhos ?? []).filter((n) => n.responsavel_id === id).reduce((s, n) => s + Number(n.valor), 0);
  const metaDe = (id: string) => Number(metas?.find((m) => m.usuario_id === id)?.valor ?? 0);
  const metaLoja = (metas ?? []).reduce((s, m) => s + Number(m.valor), 0);

  const minhaMeta = metaDe(usuarioId), meuVendido = vendidoDe(usuarioId);
  const card = "rounded-[13px] border border-linha bg-card p-4 sm:p-5";
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Metas</h1>
      <p className="mb-5 mt-1 capitalize text-suave">{nome}</p>

      {gerencia ? (
        <>
          <section className={`${card} mb-5`}>
            <p className="text-sm text-suave">A loja vendeu</p>
            <p className="text-3xl font-bold tabular-nums">{moeda(vendidoLoja)}</p>
            <p className="mb-3 text-sm text-suave">Meta da loja (soma das metas): <b className="text-grafite">{moeda(metaLoja)}</b></p>
            <Barra vendido={vendidoLoja} meta={metaLoja} />
          </section>
          <h2 className="mb-3 text-base font-semibold">Vendedores</h2>
          <ul className="space-y-3">
            {membros?.filter((m) => m.papel !== "dono").map((m) => (
              <li key={m.usuario_id} className={card}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <b>{m.nome ?? "Sem nome"}</b>
                  <span className="text-sm tabular-nums">{moeda(vendidoDe(m.usuario_id))} <span className="text-suave">de {moeda(metaDe(m.usuario_id))}</span></span>
                </div>
                <Barra vendido={vendidoDe(m.usuario_id)} meta={metaDe(m.usuario_id)} />
              </li>
            ))}
            {!membros?.some((m) => m.papel !== "dono") && <li className="text-sm text-suave">Nenhum vendedor cadastrado ainda.</li>}
          </ul>
          <p className="mt-4 text-xs text-suave">Para mudar uma meta, use a aba Vendedores.</p>
        </>
      ) : (
        <>
          <section className={`${card} mb-4`}>
            <p className="text-sm text-suave">Sua meta</p>
            <p className="text-3xl font-bold tabular-nums">{moeda(minhaMeta)}</p>
            <p className="mb-3 mt-2 text-sm">Você vendeu <b className="tabular-nums">{moeda(meuVendido)}</b></p>
            <Barra vendido={meuVendido} meta={minhaMeta} />
          </section>
          <section className={card}>
            <p className="text-sm text-suave">A loja vendeu</p>
            <p className="text-2xl font-bold tabular-nums">{moeda(vendidoLoja)}</p>
            <p className="text-xs text-suave">no mês, somando toda a equipe</p>
          </section>
        </>
      )}
    </>
  );
}
