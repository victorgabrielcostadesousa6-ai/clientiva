"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { organizacaoPorNome } from "@/lib/organizacao";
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
  let contato_id = String(f.get("contato_id") ?? "");
  const novoNome = String(f.get("novo_nome") ?? "").trim();
  const etapa_id = String(f.get("etapa_id") ?? "");
  if (!titulo || (!contato_id && !novoNome) || !etapa_id) return { erro: "Preencha título, contato e etapa." };
  if (!id && !contato_id && novoNome) {
    const organizacao_id = await organizacaoPorNome(supabase, empresaId, String(f.get("novo_organizacao") ?? ""));
    const { data: c, error: ec } = await supabase.from("contatos").insert({
      empresa_id: empresaId, nome: novoNome.slice(0, 120), telefone: String(f.get("novo_telefone") ?? "").trim().slice(0, 30) || null,
      status: "lead", responsavel_id: usuarioId, organizacao_id,
    }).select("id").single();
    if (ec || !c) return { erro: "Não foi possível criar o contato: " + (ec?.message ?? "") };
    contato_id = c.id as string;
  }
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

// Atalho: marcar o negócio como ganho ou perdido (com motivo)
export async function fecharNegocio(id: string, tipo: "ganho" | "perdido", f: FormData) {
  const { supabase } = await empresaAtual();
  // A etapa de ganho/perdido é a do mesmo funil do negócio
  const { data: atual } = await supabase.from("negocios").select("etapas_funil(funil_id)").eq("id", id).maybeSingle();
  const funilId = (atual?.etapas_funil as unknown as { funil_id: string } | null)?.funil_id;
  let qe = supabase.from("etapas_funil").select("id").eq("tipo", tipo).order("ordem").limit(1);
  if (funilId) qe = qe.eq("funil_id", funilId);
  const { data: etapa } = await qe.maybeSingle();
  if (!etapa) redirect(`/funil/${id}`);
  const motivo = tipo === "perdido" ? String(f.get("motivo") ?? "").trim().slice(0, 80) || null : null;
  await supabase.from("negocios").update({ etapa_id: etapa.id, motivo_perda: motivo }).eq("id", id);
  revalidatePath("/funil");
  redirect("/funil");
}
