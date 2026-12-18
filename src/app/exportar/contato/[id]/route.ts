import { registrarEvento } from "@/lib/lgpd";
import { empresaAtual } from "@/lib/empresa";

// LGPD: todos os dados de um contato em JSON (o RLS limita ao que o usuário pode ver).
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, empresaId, papel } = await empresaAtual();
  if (papel === "vendedor") return new Response("Sem permissão", { status: 403 });
  const { data: contato } = await supabase.from("contatos").select("*").eq("id", id).maybeSingle();
  if (!contato) return new Response("Não encontrado", { status: 404 });
  await registrarEvento(supabase, empresaId, "exportar", "contato", id, { motivo: "dados do titular" });
  const [interacoes, tarefas, negocios] = await Promise.all([
    supabase.from("interacoes").select("tipo, descricao, data").eq("contato_id", id).order("data"),
    supabase.from("tarefas").select("titulo, data_hora, concluida").eq("contato_id", id),
    supabase.from("negocios").select("titulo, valor, status, criado_em, fechado_em, motivo_perda").eq("contato_id", id),
  ]);
  const corpo = JSON.stringify({ exportado_em: new Date().toISOString(), contato, interacoes: interacoes.data, tarefas: tarefas.data, negocios: negocios.data }, null, 2);
  return new Response(corpo, { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="contato-${id.slice(0, 8)}.json"` } });
}
