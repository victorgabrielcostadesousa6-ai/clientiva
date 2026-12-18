import { empresaAtual } from "@/lib/empresa";
import { NegocioForm } from "@/components/negocio-form";

export default async function NovoNegocio({ searchParams }: { searchParams: Promise<{ etapa?: string }> }) {
  const { etapa } = await searchParams;
  const { supabase } = await empresaAtual();
  const [c, p, e] = await Promise.all([
    supabase.from("contatos").select("id, nome").order("nome"),
    supabase.from("produtos").select("id, nome, valor_padrao").order("nome"),
    supabase.from("etapas_funil").select("id, nome").order("ordem"),
  ]);
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Novo negócio</h1>
      <NegocioForm contatos={c.data ?? []} produtos={p.data ?? []} etapas={e.data ?? []} etapaInicial={etapa} />
    </>
  );
}
