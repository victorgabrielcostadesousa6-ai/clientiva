import { empresaAtual } from "@/lib/empresa";
import { NegocioForm } from "@/components/negocio-form";

export default async function NovoNegocio({ searchParams }: { searchParams: Promise<{ etapa?: string; funil?: string }> }) {
  const { etapa, funil } = await searchParams;
  const { supabase } = await empresaAtual();
  const [c, p, e, f] = await Promise.all([
    supabase.from("contatos").select("id, nome").order("nome"),
    supabase.from("produtos").select("id, nome, valor_padrao").order("nome"),
    supabase.from("etapas_funil").select("id, nome, funil_id, ordem").order("ordem"),
    supabase.from("funis").select("id, nome").order("ordem"),
  ]);
  const funis = f.data ?? [];
  const etapas = funis.flatMap((fu) => (e.data ?? []).filter((x) => x.funil_id === fu.id).map((x) => ({ id: x.id, nome: funis.length > 1 ? `${fu.nome} · ${x.nome}` : x.nome })));
  const inicial = etapa ?? (e.data ?? []).find((x) => x.funil_id === funil)?.id;
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Novo negócio</h1>
      <NegocioForm contatos={c.data ?? []} produtos={p.data ?? []} etapas={etapas} etapaInicial={inicial} />
    </>
  );
}
