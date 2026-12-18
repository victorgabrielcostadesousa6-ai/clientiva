import { empresaAtual } from "@/lib/empresa";
import { paraCsv, respostaCsv } from "@/lib/csv-saida";

// Exporta os contatos que o usuário pode ver (o RLS já limita por empresa e papel).
export async function GET() {
  const { supabase } = await empresaAtual();
  const { data } = await supabase.from("contatos").select("nome, telefone, email, status, tags, observacoes, criado_em, origens(nome)").order("nome").limit(10000);
  const linhas = (data ?? []).map((c) => [c.nome, c.telefone, c.email, c.status, (c.origens as unknown as { nome: string } | null)?.nome, c.tags.join(";"), c.observacoes, c.criado_em.slice(0, 10)]);
  return respostaCsv("contatos.csv", paraCsv(["nome", "telefone", "email", "status", "origem", "tags", "observacoes", "criado_em"], linhas));
}
