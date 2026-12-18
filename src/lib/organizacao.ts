import type { SupabaseClient } from "@supabase/supabase-js";

// Acha a empresa cliente pelo nome (da própria empresa) ou cria uma nova. O RLS isola por empresa.
export async function organizacaoPorNome(supabase: SupabaseClient, empresaId: string, nomeBruto: string): Promise<string | null> {
  const nome = nomeBruto.trim().slice(0, 120);
  if (!nome) return null;
  const { data: achada } = await supabase.from("organizacoes").select("id").eq("empresa_id", empresaId).ilike("nome", nome.replace(/[%_\\]/g, "")).limit(1).maybeSingle();
  if (achada) return achada.id as string;
  const { data: nova } = await supabase.from("organizacoes").insert({ empresa_id: empresaId, nome }).select("id").single();
  return (nova?.id as string) ?? null;
}
