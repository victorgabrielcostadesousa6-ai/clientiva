import { empresaAtual } from "@/lib/empresa";
import { ContatoForm } from "@/components/contato-form";

export default async function NovoContato() {
  const { supabase } = await empresaAtual();
  const { data: orgs } = await supabase.from("organizacoes").select("id, nome").order("nome");
  const { data: origens } = await supabase.from("origens").select("id, nome").order("nome");
  const { data: camposDef } = await supabase.from("campos_personalizados").select("id, nome, tipo").order("ordem");
  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Novo contato</h1>
      <ContatoForm organizacoes={(orgs ?? []).map((o) => o.nome)} origens={origens ?? []} camposDef={camposDef ?? []} />
    </>
  );
}
