import { empresaAtual } from "@/lib/empresa";
import { adicionarProduto, apagarProduto } from "./actions";

export default async function Configuracoes() {
  const { supabase, papel } = await empresaAtual();
  const podeEditar = papel === "dono" || papel === "gestor";
  const { data: produtos } = await supabase.from("produtos").select("id, nome, valor_padrao").order("nome");
  return (
    <>
      <h1 className="mb-6 text-4xl font-semibold">Configurações</h1>
      <h2 className="mb-3 text-2xl font-semibold">Produtos e serviços</h2>
      <ul className="mb-4 max-w-xl divide-y divide-areia rounded-xl border border-areia bg-white/60">
        {!produtos?.length && <li className="px-4 py-3 text-sm text-grafite/70">Nenhum produto cadastrado.</li>}
        {produtos?.map((p) => (
          <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <span>{p.nome} · {Number(p.valor_padrao).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
            {podeEditar && (
              <form action={apagarProduto.bind(null, p.id)}><button className="text-red-800/80 underline">Apagar</button></form>
            )}
          </li>
        ))}
      </ul>
      {podeEditar && (
        <form action={adicionarProduto} className="flex max-w-xl flex-wrap gap-2">
          <input name="nome" required placeholder="Nome do produto" className="min-w-48 flex-1 rounded-lg border border-areia bg-white/70 px-3 py-2 text-sm" />
          <input name="valor" placeholder="Valor padrão" inputMode="decimal" className="w-36 rounded-lg border border-areia bg-white/70 px-3 py-2 text-sm" />
          <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Adicionar</button>
        </form>
      )}
      <p className="mt-8 text-sm text-grafite/70">Etapas do funil, equipe e dados da empresa serão configuráveis aqui (Fase 6).</p>
    </>
  );
}
