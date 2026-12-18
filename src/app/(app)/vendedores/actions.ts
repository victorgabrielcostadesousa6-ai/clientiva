"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";

export async function convidarVendedor(f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const p = String(f.get("papel")) === "gestor" && papel === "dono" ? "gestor" : "vendedor";
  if (!empresaId || !email || (papel !== "dono" && papel !== "gestor")) return;
  await supabase.from("convites").insert({ empresa_id: empresaId, email, papel: p });
  revalidatePath("/vendedores");
}
export async function cancelarConviteV(id: string) {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono" && papel !== "gestor") return;
  await supabase.from("convites").delete().eq("id", id);
  revalidatePath("/vendedores");
}
export async function mudarPapelV(usuarioId: string, f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || papel !== "dono") return;
  const p = String(f.get("papel")) === "gestor" ? "gestor" : "vendedor";
  await supabase.from("membros").update({ papel: p }).eq("empresa_id", empresaId).eq("usuario_id", usuarioId).neq("papel", "dono");
  revalidatePath("/vendedores");
}
export async function removerVendedor(usuarioId: string) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) return;
  // O banco reatribui contatos, negócios, tarefas e conversas ao responsável pela remoção
  await supabase.rpc("remover_membro", { p_empresa: empresaId, p_usuario: usuarioId });
  revalidatePath("/vendedores");
}
export async function salvarMetaV(usuarioId: string, f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) return;
  const mes = mesAtual().inicio.toISOString().slice(0, 7) + "-01";
  const bruto = String(f.get("valor") ?? "").replace(/\./g, "").replace(",", ".");
  const valor = Math.max(0, Number(bruto) || 0);
  await supabase.from("metas").upsert({ empresa_id: empresaId, usuario_id: usuarioId, mes, valor }, { onConflict: "empresa_id,usuario_id,mes" });
  revalidatePath("/vendedores");
}

export async function criarComSenhaProvisoria(_: { erro?: string; senha?: string; email?: string } | undefined, f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return { erro: "Sem empresa." };
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const { data, error } = await supabase.rpc("criar_usuario_provisorio", { p_empresa: empresaId, p_email: email, p_nome: String(f.get("nome") ?? ""), p_papel: String(f.get("papel") ?? "vendedor") });
  if (error || typeof data !== "string") return { erro: error?.message ?? "Não foi possível criar." };
  revalidatePath("/vendedores");
  return { senha: data, email };
}
