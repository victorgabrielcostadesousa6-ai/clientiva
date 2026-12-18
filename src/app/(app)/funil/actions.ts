"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

export async function moverNegocio(id: string, etapaId: string) {
  const { supabase } = await empresaAtual();
  // O banco ajusta o status (aberto/ganho/perdido) conforme o tipo da etapa.
  const { error } = await supabase.from("negocios").update({ etapa_id: etapaId }).eq("id", id);
  revalidatePath("/funil");
  return { ok: !error };
}

// Cria (id = null) ou edita um negócio
export async function salvarNegocio(id: string | null, _: { erro?: string } | undefined, f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  if (!empresaId) return { erro: "Usuário sem empresa." };
  const titulo = String(f.get("titulo") ?? "").trim();
  const contato_id = String(f.get("contato_id") ?? "");
  const etapa_id = String(f.get("etapa_id") ?? "");
  if (!titulo || !contato_id || !etapa_id) return { erro: "Preencha título, contato e etapa." };
  const campos = {
    titulo, contato_id, etapa_id,
    produto_id: String(f.get("produto_id") ?? "") || null,
    valor: Number(String(f.get("valor") ?? "0").replace(/\./g, "").replace(",", ".")) || 0,
    data_prevista: String(f.get("data_prevista") ?? "") || null,
  };
  const { error } = id
    ? await supabase.from("negocios").update(campos).eq("id", id)
    : await supabase.from("negocios").insert({ ...campos, empresa_id: empresaId, responsavel_id: usuarioId });
  if (error) return { erro: "Não foi possível salvar: " + error.message };
  revalidatePath("/funil");
  redirect("/funil");
}

export async function apagarNegocio(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("negocios").delete().eq("id", id);
  revalidatePath("/funil");
  redirect("/funil");
}
