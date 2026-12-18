import { registrarEvento } from "@/lib/lgpd";
import { empresaAtual } from "@/lib/empresa";
import { paraCsv, respostaCsv } from "@/lib/csv-saida";

// Exporta os contatos que o usuário pode ver (o RLS já limita por empresa e papel).
export async function GET() {
  const { supabase, papel, empresaId } = await empresaAtual();
  if (papel === "vendedor") return new Response("Sem permissão para exportar", { status: 403 });
  const { data } = await supabase.from("contatos").select("nome, telefone, email, status, tags, observacoes, criado_em, origens(nome)").order("nome").limit(10000);
  await registrarEvento(supabase, empresaId, "exportar", "contatos", null, { linhas: data?.length ?? 0 });
  const linhas = (data ?? []).map((c) => [c.nome, c.telefone, c.email, c.status, (c.origens as unknown as { nome: string } | null)?.nome, c.tags.join(";"), c.observacoes, c.criado_em.slice(0, 10)]);
  return respostaCsv("contatos.csv", paraCsv(["nome", "telefone", "email", "status", "origem", "tags", "observacoes", "criado_em"], linhas));
}
