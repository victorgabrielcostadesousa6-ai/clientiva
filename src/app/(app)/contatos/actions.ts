"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

function lerCampos(f: FormData) {
  const tags = String(f.get("tags") ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  return {
    nome: String(f.get("nome") ?? "").trim(),
    telefone: String(f.get("telefone") ?? "").trim() || null,
    email: String(f.get("email") ?? "").trim() || null,
    origem_id: String(f.get("origem_id") ?? "") || null,
    observacoes: String(f.get("observacoes") ?? "").trim() || null,
    tags,
    status: ["lead", "cliente", "descartado"].includes(String(f.get("status"))) ? String(f.get("status")) : "lead",
  };
}

export async function salvarContato(id: string | null, _: { erro?: string } | undefined, f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  if (!empresaId) return { erro: "Usuário sem empresa." };
  const base = lerCampos(f);
  if (!base.nome) return { erro: "Informe o nome." };
  // Campos personalizados: só valem os que a empresa criou
  const { data: defs } = await supabase.from("campos_personalizados").select("id");
  const extras: Record<string, string> = {};
  for (const d of defs ?? []) { const v = String(f.get(`campo_${d.id}`) ?? "").trim().slice(0, 200); if (v) extras[d.id] = v; }
  const campos = { ...base, campos: extras };
  const { error } = id
    ? await supabase.from("contatos").update(campos).eq("id", id)
    : await supabase.from("contatos").insert({ ...campos, empresa_id: empresaId, responsavel_id: usuarioId });
  if (error) return { erro: "Não foi possível salvar: " + error.message };
  revalidatePath("/contatos");
  redirect("/contatos");
}

export async function apagarContato(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("contatos").delete().eq("id", id);
  revalidatePath("/contatos");
  redirect("/contatos");
}
