import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";

export default async function EmpresasClientes() {
  const { supabase } = await empresaAtual();
  const [{ data: orgs }, { data: contatos }, { data: negocios }] = await Promise.all([
    supabase.from("organizacoes").select("id, nome, telefone, site").order("nome").limit(1000),
    supabase.from("contatos").select("id, nome, organizacao_id").not("organizacao_id", "is", null).limit(5000),
    supabase.from("negocios").select("valor, status, contato_id, contatos(organizacao_id)").limit(5000),
  ]);
  const porOrg = new Map<string, { contatos: { id: string; nome: string }[]; aberto: number; ganho: number }>();
  (orgs ?? []).forEach((o) => porOrg.set(o.id, { contatos: [], aberto: 0, ganho: 0 }));
  (contatos ?? []).forEach((c) => porOrg.get(c.organizacao_id as string)?.contatos.push({ id: c.id, nome: c.nome }));
  (negocios ?? []).forEach((n) => {
    const oid = (n.contatos as unknown as { organizacao_id: string | null } | null)?.organizacao_id;
    const x = oid ? porOrg.get(oid) : null;
    if (!x) return;
    if (n.status === "aberto") x.aberto += Number(n.valor); else if (n.status === "ganho") x.ganho += Number(n.valor);
  });
  const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  return (
    <>
      <Link href="/contatos" className="text-sm text-bronze underline">← Contatos</Link>
      <h1 className="mb-1 mt-2 text-[29px] font-bold">Empresas clientes</h1>
      <p className="mb-6 text-suave">Empresas que reúnem vários contatos. Para vincular, preencha &quot;Empresa do cliente&quot; no cadastro do contato.</p>
      <div className="overflow-x-auto rounded-[13px] border border-linha bg-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-areia/60 text-xs text-suave"><tr>{["Empresa", "Contatos", "Em negociação", "Já vendido"].map((h) => <th key={h} className="px-[18px] py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {(orgs ?? []).map((o) => {
              const x = porOrg.get(o.id)!;
              return (
                <tr key={o.id} className="border-t border-linha align-top">
                  <td className="px-[18px] py-3 font-medium">{o.nome}</td>
                  <td className="px-[18px] py-3">{x.contatos.length ? x.contatos.map((c) => <Link key={c.id} href={`/contatos/${c.id}`} className="mr-2 inline-block text-bronze hover:underline">{c.nome}</Link>) : <span className="text-suave">-</span>}</td>
                  <td className="px-[18px] py-3 tabular-nums">{moeda(x.aberto)}</td>
                  <td className="px-[18px] py-3 tabular-nums">{moeda(x.ganho)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!orgs?.length && <p className="p-6 text-sm text-suave">Nenhuma empresa cliente ainda.</p>}
      </div>
    </>
  );
}
