"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

export async function salvarFiltro(tela: "contatos" | "funil", f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim().slice(0, 40);
  const consulta = String(f.get("consulta") ?? "").slice(0, 300);
  if (!empresaId || !usuarioId || !nome || !consulta) return;
  await supabase.from("filtros_salvos").insert({ empresa_id: empresaId, usuario_id: usuarioId, tela, nome, consulta });
  revalidatePath("/" + tela);
}
export async function apagarFiltro(tela: string, id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("filtros_salvos").delete().eq("id", id);
  revalidatePath("/" + tela);
}
