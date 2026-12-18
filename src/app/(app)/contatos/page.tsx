import { FiltrosSalvos } from "@/components/filtros-salvos";
import Link from "next/link";
import { empresaAtual, linkWhatsapp } from "@/lib/empresa";
import { Temperatura, haQuanto, type Radar } from "@/components/temperatura";

export default async function Contatos({ searchParams }: { searchParams: Promise<{ q?: string; origem?: string; tag?: string; status?: string; temp?: string }> }) {
  const { q = "", origem = "", tag = "", status = "", temp = "" } = await searchParams;
  const { supabase, papel } = await empresaAtual();

  const { data: origens } = await supabase.from("origens").select("id, nome").order("nome");
  let busca = supabase
    .from("contatos")
    .select("id, nome, telefone, email, tags, status, origens(nome)")
    .order("criado_em", { ascending: false })
    .limit(200);
  const termo = q.replace(/[%,()]/g, " ").trim();
  if (termo) busca = busca.or(`nome.ilike.%${termo}%,telefone.ilike.%${termo}%,email.ilike.%${termo}%`);
  if (origem) busca = busca.eq("origem_id", origem);
  if (status) busca = busca.eq("status", status);
  if (tag) busca = busca.contains("tags", [tag]);
  const { data: lista } = await busca;
  const { data: radarLista } = await supabase.from("contatos_radar").select("contato_id, ultimo_contato_em, pontos, temperatura").in("contato_id", (lista ?? []).map((c) => c.id));
  const radar = new Map((radarLista as Radar[] | null ?? []).map((r) => [r.contato_id, r]));
  const contatos = temp ? (lista ?? []).filter((c) => radar.get(c.id)?.temperatura === temp) : lista;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-semibold">Contatos</h1><p className="text-sm text-grafite/60">{contatos?.length ?? 0} na lista</p></div>
        <div className="flex gap-2">
          {papel !== "vendedor" && <a href="/exportar/contatos" className="rounded-lg border border-linha bg-white px-4 py-2 text-sm text-grafite/80 hover:border-champanhe">Exportar CSV</a>}
          <Link href="/contatos/importar" className="rounded-lg border border-linha bg-white px-4 py-2 text-sm text-grafite/80 hover:border-champanhe">Importar CSV</Link>
          <Link href="/contatos/novo" className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite hover:opacity-90">Novo contato</Link>
        </div>
      </div>

      <p className="mb-3 text-[13px]"><Link href="/contatos/empresas" className="text-bronze underline">Ver empresas clientes</Link></p>
      <FiltrosSalvos tela="contatos" consulta={new URLSearchParams(Object.entries({ q, origem, tag, status, temp }).filter(([, v]) => v)).toString()} />
      <form className="mb-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, telefone ou e-mail" className="min-w-64 flex-1 rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe" />
        <select name="origem" defaultValue={origem} className="rounded-lg border border-linha bg-white px-3 py-2 text-sm">
          <option value="">Todas as origens</option>
          {origens?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
        <select name="status" defaultValue={status} className="rounded-lg border border-linha bg-white px-3 py-2 text-sm">
          <option value="">Todos os status</option>
          <option value="lead">Leads</option><option value="cliente">Clientes</option><option value="descartado">Descartados</option>
        </select>
        <select name="temp" defaultValue={temp} className="rounded-lg border border-linha bg-white px-3 py-2 text-sm">
          <option value="">Qualquer temperatura</option>
          <option value="quente">Quentes</option><option value="morno">Mornos</option><option value="frio">Frios</option>
        </select>
        <input name="tag" defaultValue={tag} placeholder="Tag" className="w-32 rounded-lg border border-linha bg-white px-3 py-2 text-sm" />
        <button className="rounded-lg border border-linha bg-white px-4 py-2 text-sm text-grafite/80 hover:border-champanhe">Filtrar</button>
        {(q || origem || tag || status || temp) && <Link href="/contatos" className="self-center text-sm text-bronze underline">Limpar</Link>}
      </form>

      {!contatos?.length ? (
        <div className="rounded-xl border border-dashed border-linha bg-white px-6 py-12 text-center">
          <p className="font-medium">Nenhum contato encontrado</p>
          <p className="mt-1 text-sm text-grafite/60">Cadastre um contato ou importe sua lista em CSV.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-linha bg-areia/50 text-xs text-grafite/60">
              <tr><th className="px-4 py-2.5 font-medium">Nome</th><th className="px-4 py-2.5 font-medium">Contato</th><th className="px-4 py-2.5 font-medium max-md:hidden">Origem</th><th className="px-4 py-2.5 font-medium">Status</th><th className="px-4 py-2.5 font-medium">Radar</th><th className="px-4 py-2.5" /></tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {contatos.map((c) => {
                const wa = linkWhatsapp(c.telefone);
                const orig = (c.origens as unknown as { nome: string } | null)?.nome;
                const ini = c.nome.split(" ").filter(Boolean).slice(0, 2).map((p: string) => p[0]).join("").toUpperCase();
                return (
                  <tr key={c.id} className="hover:bg-marfim">
                    <td className="px-4 py-3">
                      <Link href={`/contatos/${c.id}`} className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-areia text-xs font-semibold text-bronze">{ini}</span>
                        <span><span className="block font-medium">{c.nome}</span>
                          {c.tags.length > 0 && <span className="mt-0.5 flex flex-wrap gap-1">{c.tags.map((t: string) => <span key={t} className="rounded bg-areia px-1.5 text-[11px] text-bronze">{t}</span>)}</span>}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-grafite/70"><span className="block">{c.telefone}</span><span className="block text-xs">{c.email}</span></td>
                    <td className="px-4 py-3 text-grafite/70 max-md:hidden">{orig ?? "—"}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs ${c.status === "cliente" ? "bg-salvia/40 text-grafite" : c.status === "descartado" ? "bg-grafite/10 text-grafite/60" : "bg-champanhe/25 text-bronze"}`}>{c.status === "cliente" ? "Cliente" : c.status === "descartado" ? "Descartado" : "Lead"}</span></td>
                    <td className="px-4 py-3"><Temperatura valor={radar.get(c.id)?.temperatura} /><span className="mt-0.5 block text-[11px] text-grafite/60">{haQuanto(radar.get(c.id)?.ultimo_contato_em)}</span></td>
                    <td className="px-4 py-3 text-right">{wa && <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg border border-linha px-3 py-1.5 text-xs text-grafite/80 hover:border-salvia hover:bg-salvia/20">WhatsApp</a>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
