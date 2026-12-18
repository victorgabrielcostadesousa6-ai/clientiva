import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { Kanban } from "@/components/kanban";

export default async function Funil() {
  const { supabase } = await empresaAtual();
  const { data: etapas } = await supabase.from("etapas_funil").select("id, nome, tipo").order("ordem");
  const { data: negocios } = await supabase
    .from("negocios").select("id, titulo, valor, etapa_id, contatos(nome)").order("criado_em", { ascending: false });
  const lista = (negocios ?? []).map((n) => ({
    id: n.id, titulo: n.titulo, valor: Number(n.valor), etapa_id: n.etapa_id,
    contato: (n.contatos as unknown as { nome: string } | null)?.nome ?? null,
  }));
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-semibold">Funil</h1><p className="text-sm text-grafite/60">{lista.length} negócios · arraste os cartões entre as etapas</p></div>
        <div className="flex gap-2"><a href="/exportar/negocios" className="rounded-lg border border-linha bg-white px-4 py-2 text-sm text-grafite/80 hover:border-champanhe">Exportar CSV</a>
        <Link href="/funil/novo" className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite hover:opacity-90">Novo negócio</Link></div>
      </div>
      {/* key força o quadro a recarregar quando os dados mudam */}
      <Kanban key={lista.map((n) => n.id + n.etapa_id).join()} etapas={etapas ?? []} negocios={lista} />
    </>
  );
}
