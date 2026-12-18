import { registrarEvento } from "@/lib/lgpd";
import { empresaAtual } from "@/lib/empresa";
import { paraCsv, respostaCsv } from "@/lib/csv-saida";

export async function GET() {
  const { supabase, papel, empresaId } = await empresaAtual();
  if (papel === "vendedor") return new Response("Sem permissão para exportar", { status: 403 });
  const { data } = await supabase.from("negocios").select("titulo, valor, status, data_prevista, criado_em, contatos(nome), etapas_funil(nome)").order("criado_em", { ascending: false }).limit(10000);
  await registrarEvento(supabase, empresaId, "exportar", "negocios", null, { linhas: data?.length ?? 0 });
  const linhas = (data ?? []).map((n) => [n.titulo, (n.contatos as unknown as { nome: string } | null)?.nome, (n.etapas_funil as unknown as { nome: string } | null)?.nome, n.status, Number(n.valor).toFixed(2).replace(".", ","), n.data_prevista, n.criado_em.slice(0, 10)]);
  return respostaCsv("negocios.csv", paraCsv(["titulo", "contato", "etapa", "status", "valor", "data_prevista", "criado_em"], linhas));
}
