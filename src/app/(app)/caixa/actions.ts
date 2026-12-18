"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { enviarWhatsapp } from "@/lib/whatsapp";

export async function responder(id: string, f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  const texto = String(f.get("texto") ?? "").trim().slice(0, 2000);
  if (!empresaId || !texto) return;
  const { data: c } = await supabase.from("conversas").select("canal").eq("id", id).maybeSingle();
  if (c?.canal === "whatsapp") {
    const erro = await enviarWhatsapp(supabase, empresaId, id, texto, usuarioId);
    revalidatePath(`/caixa/${id}`);
    if (erro) redirect(`/caixa/${id}?erro=${encodeURIComponent(erro)}`);
    return;
  }
  await supabase.from("mensagens").insert({ empresa_id: empresaId, conversa_id: id, direcao: "saida", texto, autor_id: usuarioId });
  revalidatePath(`/caixa/${id}`);
}
export async function criarNegocioDaConversa(id: string) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  if (!empresaId) return;
  const { data: c } = await supabase.from("conversas").select("contato_id, contatos(nome)").eq("id", id).maybeSingle();
  if (!c?.contato_id) return;
  const { data: ja } = await supabase.from("negocios").select("id").eq("contato_id", c.contato_id).eq("status", "aberto").limit(1).maybeSingle();
  if (!ja) {
    const { data: funil } = await supabase.from("funis").select("id").order("ordem").limit(1).maybeSingle();
    let qe = supabase.from("etapas_funil").select("id").eq("tipo", "aberta");
    if (funil) qe = qe.eq("funil_id", funil.id);
    const { data: etapa } = await qe.order("ordem").limit(1).maybeSingle();
    if (etapa) await supabase.from("negocios").insert({ empresa_id: empresaId, contato_id: c.contato_id, titulo: "WhatsApp: " + ((c.contatos as unknown as { nome: string } | null)?.nome ?? "cliente"), etapa_id: etapa.id, responsavel_id: usuarioId });
  }
  revalidatePath(`/caixa/${id}`);
}
export async function registrarEntrada(id: string, f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  const texto = String(f.get("texto") ?? "").trim().slice(0, 2000);
  if (!empresaId || !texto) return;
  // resposta recebida por outro meio (e-mail, telefone) registrada à mão
  await supabase.from("mensagens").insert({ empresa_id: empresaId, conversa_id: id, direcao: "entrada", texto, autor_id: usuarioId });
  revalidatePath(`/caixa/${id}`);
}
export async function transferir(id: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const novo = String(f.get("responsavel") ?? "") || null;
  await supabase.from("conversas").update({ responsavel_id: novo }).eq("id", id);
  revalidatePath("/caixa");
  redirect("/caixa");
}
export async function alterarStatus(id: string, status: "aberta" | "encerrada") {
  const { supabase } = await empresaAtual();
  await supabase.from("conversas").update({ status }).eq("id", id);
  revalidatePath("/caixa"); revalidatePath(`/caixa/${id}`);
}
export async function assumir(id: string) {
  const { supabase, usuarioId } = await empresaAtual();
  await supabase.from("conversas").update({ responsavel_id: usuarioId }).eq("id", id);
  revalidatePath(`/caixa/${id}`); revalidatePath("/caixa");
}
export async function novaConversaEmail(f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  if (!empresaId) return;
  const assunto = String(f.get("assunto") ?? "").trim().slice(0, 160) || "E-mail";
  const texto = String(f.get("texto") ?? "").trim().slice(0, 2000);
  const contato_id = String(f.get("contato_id") ?? "") || null;
  if (!texto) return;
  const { data: c } = await supabase.from("conversas").insert({ empresa_id: empresaId, contato_id, canal: "email", assunto, responsavel_id: usuarioId }).select("id").single();
  if (!c) return;
  await supabase.from("mensagens").insert({ empresa_id: empresaId, conversa_id: c.id, direcao: "entrada", texto, autor_id: usuarioId });
  redirect(`/caixa/${c.id}`);
}
