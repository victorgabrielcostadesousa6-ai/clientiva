import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { CopiarLink } from "@/components/copiar-link";
import { criarEmpresa, definirAtiva } from "./actions";
import { DonoProvisorio } from "@/components/dono-provisorio";

const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";

export default async function Admin({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const { supabase, ehAdmin } = await empresaAtual();
  if (!ehAdmin) redirect("/voltar");
  // A administração enxerga todas as empresas (política do banco para administradores).
  const { data: empresas } = await supabase.from("empresas").select("id, nome, plano, ativa, criado_em").order("criado_em", { ascending: false });
  const { data: convites } = await supabase.from("convites").select("empresa_id, email, aceito, token, expira_em").eq("papel", "dono");

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Administração Clientiva</h1>
      {erro && <p className="mb-4 max-w-2xl rounded-lg bg-areia px-4 py-2 text-sm text-red-800/90">{erro}</p>}

      <h2 className="mb-3 text-base font-semibold">Nova empresa</h2>
      <form action={criarEmpresa} className="mb-10 flex max-w-2xl flex-wrap gap-2">
        <input name="nome" required placeholder="Nome da empresa" className={`${caixa} min-w-48 flex-1`} />
        <input name="email_dono" type="email" placeholder="E-mail do dono (convite)" className={`${caixa} min-w-48 flex-1`} />
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Criar</button>
      </form>

      <h2 className="mb-3 text-base font-semibold">Empresas</h2>
      <ul className="max-w-2xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
        {empresas?.map((e) => {
          const dono = convites?.find((c) => c.empresa_id === e.id);
          return (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div>
                <p className="font-medium">{e.nome} <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${e.ativa ? "bg-salvia/60" : "bg-areia text-grafite/60"}`}>{e.ativa ? "ativa" : "desativada"}</span></p>
                <p className="text-xs text-grafite/70">plano {e.plano}{dono ? ` · dono convidado: ${dono.email} (${dono.aceito ? "aceito" : "pendente"})` : ""}{dono && !dono.aceito && <> · <CopiarLink token={dono.token} /></>}</p>
                <DonoProvisorio empresa={e.id} />
              </div>
              <form action={definirAtiva.bind(null, e.id, !e.ativa)}>
                <button className="text-xs text-bronze underline">{e.ativa ? "desativar" : "reativar"}</button>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
