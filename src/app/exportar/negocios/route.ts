import { empresaAtual } from "@/lib/empresa";
import { paraCsv, respostaCsv } from "@/lib/csv-saida";

export async function GET() {
  const { supabase } = await empresaAtual();
  const { data } = await supabase.from("negocios").select("titulo, valor, status, data_prevista, criado_em, contatos(nome), etapas_funil(nome)").order("criado_em", { ascending: false }).limit(10000);
  const linhas = (data ?? []).map((n) => [n.titulo, (n.contatos as unknown as { nome: string } | null)?.nome, (n.etapas_funil as unknown as { nome: string } | null)?.nome, n.status, Number(n.valor).toFixed(2).replace(".", ","), n.data_prevista, n.criado_em.slice(0, 10)]);
  return respostaCsv("negocios.csv", paraCsv(["titulo", "contato", "etapa", "status", "valor", "data_prevista", "criado_em"], linhas));
}
