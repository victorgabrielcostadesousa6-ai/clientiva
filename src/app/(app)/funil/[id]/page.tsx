import { notFound } from "next/navigation";
import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { NegocioForm } from "@/components/negocio-form";
import { apagarNegocio } from "../actions";

export default async function EditarNegocio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await empresaAtual();
  // O RLS devolve vazio se o negócio for de outra empresa.
  const { data: n } = await supabase.from("negocios").select("id, titulo, contato_id, produto_id, valor, etapa_id, data_prevista").eq("id", id).maybeSingle();
  if (!n) notFound();
  const [c, p, e] = await Promise.all([
    supabase.from("contatos").select("id, nome").order("nome"),
    supabase.from("produtos").select("id, nome, valor_padrao").order("nome"),
    supabase.from("etapas_funil").select("id, nome").order("ordem"),
  ]);
  return (
    <>
      <Link href="/funil" className="text-sm text-bronze underline">← Funil</Link>
      <h1 className="mb-6 mt-2 text-[29px] font-bold">Editar negócio</h1>
      <NegocioForm negocio={{ ...n, valor: Number(n.valor) }} contatos={c.data ?? []} produtos={p.data ?? []} etapas={e.data ?? []} />
      <form action={apagarNegocio.bind(null, id)} className="mt-6"><button className="text-sm text-red-800/80 underline">Excluir negócio</button></form>
    </>
  );
}
