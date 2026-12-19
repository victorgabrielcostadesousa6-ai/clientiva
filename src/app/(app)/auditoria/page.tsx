import Link from "next/link";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";

const ACOES: Record<string, string> = { insert: "Criou", update: "Alterou", delete: "Apagou", exportar: "Exportou", anonimizar: "Anonimizou", mostrar_documento: "Viu CPF/CNPJ" };
const TABELAS: Record<string, string> = { contatos: "contato", negocios: "negócio", membros: "membro da equipe", convites: "convite", empresas: "empresa", contato: "dados de um contato", relatorio: "relatório" };

export default async function Auditoria({ searchParams }: { searchParams: Promise<{ acao?: string }> }) {
  const { acao } = await searchParams;
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || papel !== "dono") redirect("/voltar");
  let q = supabase.from("auditoria").select("id, usuario_id, acao, tabela, detalhe, ip, criado_em").eq("empresa_id", empresaId).order("criado_em", { ascending: false }).limit(300);
  if (acao && ACOES[acao]) q = q.eq("acao", acao);
  const [{ data: logs }, { data: membros }] = await Promise.all([q, supabase.from("membros").select("usuario_id, nome").eq("empresa_id", empresaId)]);
  const nomes = new Map((membros ?? []).map((m) => [m.usuario_id as string, (m.nome as string) || "Usuário"]));
  const quando = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Cuiaba" });
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Auditoria</h1>
      <p className="mb-4 mt-1 max-w-2xl text-suave">Quem criou, alterou, apagou ou exportou informações da empresa. Os registros não podem ser editados nem apagados e ficam guardados por 12 meses.</p>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Link href="/auditoria" className={`rounded-md px-3 py-1 ${!acao ? "bg-champanhe font-medium" : "bg-areia"}`}>Tudo</Link>
        {Object.entries(ACOES).map(([k, v]) => <Link key={k} href={`/auditoria?acao=${k}`} className={`rounded-md px-3 py-1 ${acao === k ? "bg-champanhe font-medium" : "bg-areia"}`}>{v}</Link>)}
      </div>
      <div className="overflow-x-auto rounded-[13px] border border-linha bg-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-xs text-suave"><tr><th className="p-3">Quando</th><th className="p-3">Quem</th><th className="p-3">O que fez</th><th className="p-3">Detalhe</th><th className="p-3">IP</th></tr></thead>
          <tbody>
            {(logs ?? []).map((l) => {
              const d = (l.detalhe ?? {}) as { nome?: string; campos?: string[]; linhas?: number; motivo?: string };
              return (
                <tr key={l.id} className="border-t border-linha align-top">
                  <td className="whitespace-nowrap p-3 tabular-nums">{quando.format(new Date(l.criado_em))}</td>
                  <td className="p-3">{l.usuario_id ? nomes.get(l.usuario_id) ?? "Ex-membro" : "Sistema"}</td>
                  <td className="p-3">{ACOES[l.acao] ?? l.acao} {TABELAS[l.tabela ?? ""] ?? l.tabela}</td>
                  <td className="p-3 text-suave">{[d.nome, d.campos?.length ? "campos: " + d.campos.join(", ") : null, d.linhas != null ? `${d.linhas} linhas` : null, d.motivo].filter(Boolean).join(" · ")}</td>
                  <td className="p-3 text-xs text-suave">{l.ip ?? ""}</td>
                </tr>
              );
            })}
            {!logs?.length && <tr><td colSpan={5} className="p-4 text-suave">Nenhum registro ainda.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
