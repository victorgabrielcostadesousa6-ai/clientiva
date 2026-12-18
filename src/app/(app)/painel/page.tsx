import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";
import { CartoesMetricas, serieDiaria } from "@/components/metricas";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function Painel({ searchParams }: { searchParams: Promise<{ vendedor?: string }> }) {
  const { vendedor = "" } = await searchParams;
  const { supabase, papel, usuarioId } = await empresaAtual();
  const veTudo = papel === "dono" || papel === "gestor";
  // Vendedor só enxerga o que é dele (o RLS também garante isso no banco).
  const filtro = veTudo ? vendedor : usuarioId;
  const { inicio, fim, nome } = mesAtual();

  const [{ data: membros }, { data: etapasBrutas }, { data: funis }] = await Promise.all([
    supabase.from("membros").select("usuario_id, nome, papel").order("nome"),
    supabase.from("etapas_funil").select("id, nome, tipo, funil_id").order("ordem"),
    supabase.from("funis").select("id, nome").order("ordem"),
  ]);
  const varios = (funis?.length ?? 0) > 1;
  const etapas = (funis ?? []).flatMap((fu) => (etapasBrutas ?? []).filter((e) => e.funil_id === fu.id).map((e) => ({ ...e, nome: varios ? `${fu.nome} · ${e.nome}` : e.nome })));

  let qn = supabase.from("negocios").select("valor, status, etapa_id, fechado_em, motivo_perda, contatos(campanha, origens(nome))").limit(5000);
  let qc = supabase.from("contatos").select("id, campanha, origens(nome)", { count: "exact" })
    .gte("criado_em", inicio.toISOString()).lt("criado_em", fim.toISOString()).limit(5000);
  if (filtro) { qn = qn.eq("responsavel_id", filtro); qc = qc.eq("responsavel_id", filtro); }
  const [{ data: negocios }, { data: leadsMes, count: leads }] = await Promise.all([qn, qc]);

  const mesISO = inicio.toISOString().slice(0, 7) + "-01";
  let qm = supabase.from("metas").select("usuario_id, valor").eq("mes", mesISO);
  if (filtro) qm = qm.eq("usuario_id", filtro);
  const { data: metas } = await qm;
  const metaTotal = (metas ?? []).reduce((s, m) => s + Number(m.valor), 0);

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
  const contagem: Record<string, number> = {};
  perdidos.forEach((n) => { const k = n.motivo_perda || "Sem motivo informado"; contagem[k] = (contagem[k] ?? 0) + 1; });
  const motivos = Object.entries(contagem).sort((a, b) => b[1] - a[1]);
  const nomeOrigem = (x: unknown) => ((x as { contatos?: { origens?: { nome?: string } | null } | null } | null)?.contatos?.origens?.nome) || "Sem origem";
  const porOrigem = new Map<string, { leads: number; ganhos: number; perdidos: number; vendido: number }>();
  const linha = (k: string) => { if (!porOrigem.has(k)) porOrigem.set(k, { leads: 0, ganhos: 0, perdidos: 0, vendido: 0 }); return porOrigem.get(k)!; };
  (leadsMes ?? []).forEach((c) => { linha((c.origens as unknown as { nome?: string } | null)?.nome || "Sem origem").leads++; });
  ganhos.forEach((n) => { const l = linha(nomeOrigem(n)); l.ganhos++; l.vendido += Number(n.valor); });
  perdidos.forEach((n) => { linha(nomeOrigem(n)).perdidos++; });
  const porCampanha = new Map<string, { leads: number; ganhos: number; perdidos: number; vendido: number }>();
  const lc = (k: string) => { if (!porCampanha.has(k)) porCampanha.set(k, { leads: 0, ganhos: 0, perdidos: 0, vendido: 0 }); return porCampanha.get(k)!; };
  const camp = (x: unknown) => ((x as { contatos?: { campanha?: string | null } | null } | null)?.contatos?.campanha) || "";
  (leadsMes ?? []).forEach((c) => { if (c.campanha) lc(c.campanha).leads++; });
  ganhos.forEach((n) => { const k = camp(n); if (k) { const l = lc(k); l.ganhos++; l.vendido += Number(n.valor); } });
  perdidos.forEach((n) => { const k = camp(n); if (k) lc(k).perdidos++; });
  const campanhas = [...porCampanha.entries()].sort((a, b) => b[1].vendido - a[1].vendido || b[1].leads - a[1].leads);
  const origens = [...porOrigem.entries()].sort((a, b) => b[1].vendido - a[1].vendido || b[1].leads - a[1].leads);
  const maior = Math.max(1, ...abertas.map((a) => a.total));

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Painel</h1>
          <p className="text-sm first-letter:uppercase text-bronze">{nome}</p>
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

      <div className="mb-10">
        <CartoesMetricas itens={[
          { icone: "trofeu", titulo: "Vendido no mês", valor: moeda(vendido), numero: vendido, formato: "moeda", cor: "var(--bronze)", fundo: "#f3e0e5", serie: serieDiaria(ganhos.map((n) => ({ data: n.fechado_em, valor: Number(n.valor) }))), nota: `${ganhos.length} negócio(s) ganho(s)` },
          { icone: "contatos", titulo: "Leads novos no mês", valor: String(leads ?? 0), numero: leads ?? 0, formato: "inteiro", cor: "var(--bronze)", fundo: "#f5e5e9" },
          { icone: "alvo", titulo: "Conversão", valor: `${conversao}%`, numero: conversao, formato: "percent", cor: "#c28a5a", fundo: "#f5e9d7", nota: fechados ? `${ganhos.length} ganhos de ${fechados} fechados` : "Sem negócios fechados no mês" },
          { icone: "pasta", titulo: "Em aberto no funil", valor: moeda(abertas.reduce((s, a) => s + a.total, 0)), numero: abertas.reduce((s, a) => s + a.total, 0), formato: "moeda", cor: "var(--grafite)", fundo: "#ebe2df", nota: `${abertas.reduce((s, a) => s + a.qtd, 0)} negócio(s)` },
        ]} />
      </div>

      {metaTotal === 0 && !veTudo && <p className="mb-4 rounded-lg bg-areia px-3 py-2 text-sm">Você ainda não tem meta neste mês. Peça ao gestor para definir em Configurações.</p>}
      {metaTotal > 0 && (
        <section className="mb-10 max-w-2xl rounded-[13px] border border-linha bg-card p-5">
          <div className="mb-2 flex justify-between text-sm"><b>Meta do mês</b><span>{moeda(vendido)} de {moeda(metaTotal)} · {Math.min(100, Math.round((vendido / metaTotal) * 100))}%</span></div>
          <div className="h-2.5 rounded-full bg-areia"><div className="h-2.5 rounded-full bg-champanhe" style={{ width: `${Math.min(100, (vendido / metaTotal) * 100)}%` }} /></div>
          <p className="mt-2 text-xs text-suave">{vendido >= metaTotal ? "Meta batida. Parabéns!" : `Faltam ${moeda(metaTotal - vendido)}.`}</p>
        </section>
      )}

      <h2 className="mb-3 text-base font-semibold">Valor por etapa</h2>
      <ul className="max-w-2xl space-y-3">
        {abertas.map((a) => (
          <li key={a.nome}>
            <div className="mb-1 flex justify-between text-sm"><span>{a.nome} ({a.qtd})</span><span className="text-bronze">{moeda(a.total)}</span></div>
            <div className="h-2 rounded-full bg-areia"><div className="h-2 rounded-full bg-champanhe" style={{ width: `${(a.total / maior) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
      {origens.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-base font-semibold">De onde vêm as vendas (mês)</h2>
          <div className="max-w-3xl overflow-x-auto rounded-[13px] border border-linha bg-card">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="bg-areia/60 text-xs text-suave"><tr>{["Origem", "Leads", "Ganhos", "Vendido", "Conversão"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {origens.map(([nome, o]) => {
                  const f = o.ganhos + o.perdidos;
                  return (
                    <tr key={nome} className="border-t border-linha">
                      <td className="px-4 py-2.5 font-medium">{nome}</td>
                      <td className="px-4 py-2.5 tabular-nums">{o.leads}</td>
                      <td className="px-4 py-2.5 tabular-nums">{o.ganhos}</td>
                      <td className="px-4 py-2.5 tabular-nums">{moeda(o.vendido)}</td>
                      <td className="px-4 py-2.5 tabular-nums">{f ? `${Math.round((o.ganhos / f) * 100)}%` : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {campanhas.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-base font-semibold">Campanhas e anúncios (mês)</h2>
          <div className="max-w-3xl overflow-x-auto rounded-[13px] border border-linha bg-card">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="bg-areia/60 text-xs text-suave"><tr>{["Campanha", "Leads", "Ganhos", "Vendido", "Conversão"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {campanhas.map(([nome, o]) => {
                  const f = o.ganhos + o.perdidos;
                  return (
                    <tr key={nome} className="border-t border-linha">
                      <td className="px-4 py-2.5 font-medium">{nome}</td>
                      <td className="px-4 py-2.5 tabular-nums">{o.leads}</td>
                      <td className="px-4 py-2.5 tabular-nums">{o.ganhos}</td>
                      <td className="px-4 py-2.5 tabular-nums">{moeda(o.vendido)}</td>
                      <td className="px-4 py-2.5 tabular-nums">{f ? `${Math.round((o.ganhos / f) * 100)}%` : "-"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {motivos.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-base font-semibold">Motivos de perda no mês</h2>
          <ul className="max-w-2xl space-y-2 text-sm">
            {motivos.map(([m, q]) => <li key={m} className="flex justify-between rounded-lg border border-linha bg-card px-4 py-2"><span>{m}</span><b>{q}</b></li>)}
          </ul>
        </>
      )}
    </>
  );
}
