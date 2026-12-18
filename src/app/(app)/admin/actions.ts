"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

export async function criarEmpresa(f: FormData) {
  const { supabase, ehAdmin } = await empresaAtual();
  if (!ehAdmin) redirect("/");
  const nome = String(f.get("nome") ?? "").trim();
  if (!nome) redirect("/admin");
  const { error } = await supabase.rpc("admin_criar_empresa", { p_nome: nome, p_email_dono: String(f.get("email_dono") ?? "") });
  revalidatePath("/admin");
  redirect("/admin" + (error ? "?erro=" + encodeURIComponent(error.message) : ""));
}

export async function definirAtiva(id: string, ativa: boolean) {
  const { supabase, ehAdmin } = await empresaAtual();
  if (!ehAdmin) redirect("/");
  await supabase.rpc("admin_definir_ativa", { p_empresa: id, p_ativa: ativa });
  revalidatePath("/admin");
}

export async function donoProvisorio(empresa: string, _: { erro?: string; senha?: string; email?: string } | undefined, f: FormData) {
  const { supabase, ehAdmin } = await empresaAtual();
  if (!ehAdmin) return { erro: "Apenas a administração." };
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const { data, error } = await supabase.rpc("criar_usuario_provisorio", { p_empresa: empresa, p_email: email, p_nome: String(f.get("nome") ?? ""), p_papel: "dono" });
  if (error || typeof data !== "string") return { erro: error?.message ?? "Não foi possível criar." };
  revalidatePath("/admin");
  return { senha: data, email };
}
