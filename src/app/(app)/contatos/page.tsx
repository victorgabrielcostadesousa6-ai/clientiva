import Link from "next/link";
import { empresaAtual, linkWhatsapp } from "@/lib/empresa";

export default async function Contatos({ searchParams }: { searchParams: Promise<{ q?: string; origem?: string; tag?: string; status?: string }> }) {
  const { q = "", origem = "", tag = "", status = "" } = await searchParams;
  const { supabase } = await empresaAtual();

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
  const { data: contatos } = await busca;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold">Contatos</h1>
        <div className="flex gap-2">
          <a href="/exportar/contatos" className="rounded-lg border border-champanhe px-4 py-2 text-sm text-bronze">Exportar CSV</a>
          <Link href="/contatos/importar" className="rounded-lg border border-champanhe px-4 py-2 text-sm text-bronze">Importar CSV</Link>
          <Link href="/contatos/novo" className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite hover:opacity-90">Novo contato</Link>
        </div>
      </div>

      <form className="mb-6 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Buscar por nome, telefone ou e-mail" className="min-w-64 flex-1 rounded-lg border border-areia bg-white/70 px-3 py-2 text-sm outline-none focus:border-champanhe" />
        <select name="origem" defaultValue={origem} className="rounded-lg border border-areia bg-white/70 px-3 py-2 text-sm">
          <option value="">Todas as origens</option>
          {origens?.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
        <select name="status" defaultValue={status} className="rounded-lg border border-areia bg-white/70 px-3 py-2 text-sm">
          <option value="">Todos os status</option>
          <option value="lead">Leads</option><option value="cliente">Clientes</option><option value="descartado">Descartados</option>
        </select>
        <input name="tag" defaultValue={tag} placeholder="Tag" className="w-32 rounded-lg border border-areia bg-white/70 px-3 py-2 text-sm" />
        <button className="rounded-lg border border-champanhe px-4 py-2 text-sm text-bronze">Filtrar</button>
        {(q || origem || tag || status) && <Link href="/contatos" className="self-center text-sm text-bronze underline">Limpar</Link>}
      </form>

      {!contatos?.length ? (
        <p className="text-sm text-grafite/70">Nenhum contato encontrado.</p>
      ) : (
        <ul className="divide-y divide-areia rounded-xl border border-areia bg-white/60">
          {contatos.map((c) => {
            const wa = linkWhatsapp(c.telefone);
            const orig = (c.origens as unknown as { nome: string } | null)?.nome;
            return (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <Link href={`/contatos/${c.id}`} className="min-w-48 flex-1">
                  <p className="font-medium">{c.nome} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${c.status === "cliente" ? "bg-salvia text-grafite" : c.status === "descartado" ? "bg-grafite/15 text-grafite/70" : "bg-champanhe/40 text-bronze"}`}>{c.status}</span></p>
                  <p className="text-xs text-grafite/70">{[c.telefone, c.email, orig].filter(Boolean).join(" · ")}</p>
                  {c.tags.length > 0 && (
                    <p className="mt-1 flex flex-wrap gap-1">
                      {c.tags.map((t: string) => <span key={t} className="rounded-full bg-areia px-2 py-0.5 text-xs text-bronze">{t}</span>)}
                    </p>
                  )}
                </Link>
                {wa && <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-salvia px-3 py-1.5 text-sm text-grafite hover:opacity-90">WhatsApp</a>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
