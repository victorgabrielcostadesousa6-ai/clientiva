"use server";
import { ipDoPedido, registrarEvento } from "@/lib/lgpd";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";
import { organizacaoPorNome } from "@/lib/organizacao";

function lerCampos(f: FormData) {
  const tags = String(f.get("tags") ?? "").split(",").map((t) => t.trim()).filter(Boolean);
  return {
    nome: String(f.get("nome") ?? "").trim(),
    telefone: String(f.get("telefone") ?? "").trim() || null,
    email: String(f.get("email") ?? "").trim() || null,
    origem_id: String(f.get("origem_id") ?? "") || null,
    observacoes: String(f.get("observacoes") ?? "").trim() || null,
    tags,
    aniversario: /^\d{4}-\d{2}-\d{2}$/.test(String(f.get("aniversario") ?? "")) ? String(f.get("aniversario")) : null,
    tipo_pessoa: String(f.get("tipo_pessoa")) === "pj" ? "pj" : "pf",
    documento: String(f.get("documento") ?? "").replace(/[^0-9A-Za-z./-]/g, "").slice(0, 20) || null,
    razao_social: String(f.get("razao_social") ?? "").trim().slice(0, 120) || null,
    status: ["lead", "cliente", "descartado"].includes(String(f.get("status"))) ? String(f.get("status")) : "lead",
  };
}

export async function salvarContato(id: string | null, _: { erro?: string; duplicado?: boolean } | undefined, f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  if (!empresaId) return { erro: "Usuário sem empresa." };
  const base = lerCampos(f);
  if (!base.nome) return { erro: "Informe o nome." };
  // Campos personalizados: só valem os que a empresa criou
  const { data: defs } = await supabase.from("campos_personalizados").select("id");
  const extras: Record<string, string> = {};
  for (const d of defs ?? []) { const v = String(f.get(`campo_${d.id}`) ?? "").trim().slice(0, 200); if (v) extras[d.id] = v; }
  // Aviso de duplicado (só ao criar): mesmo e-mail ou telefone já cadastrado
  if (!id && !f.get("ignorar_duplicado")) {
    const filtros = [base.email && `email.ilike.${base.email.replace(/[%,()]/g, "")}`, base.telefone && `telefone.eq.${base.telefone.replace(/[,()]/g, "")}`].filter(Boolean);
    if (filtros.length) {
      const { data: iguais } = await supabase.from("contatos").select("nome").or(filtros.join(",")).limit(3);
      if (iguais?.length) return { duplicado: true, erro: `Já existe contato com o mesmo e-mail ou telefone: ${iguais.map((c) => c.nome).join(", ")}. Se for outra pessoa, clique em Salvar de novo para criar mesmo assim.` };
    }
  }
  const organizacao_id = await organizacaoPorNome(supabase, empresaId, String(f.get("organizacao") ?? ""));
  const campos: Record<string, unknown> = { ...base, campos: extras, organizacao_id };
  // CPF/CNPJ só muda quando a pessoa clicou em "Alterar"/"Mostrar" (o campo vem mascarado na tela)
  if (id && f.get("documento_alterado") !== "1") delete campos.documento;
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

// LGPD: remove os dados pessoais e o histórico, mantendo o registro para os números de vendas
export async function anonimizarContato(id: string) {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono" && papel !== "gestor") return;
  await supabase.rpc("anonimizar_contato", { p_contato: id, p_ip: await ipDoPedido() });
  revalidatePath("/contatos");
  redirect("/contatos");
}

// Mostra o CPF/CNPJ completo (só dono/gestor) e deixa registro na auditoria
export async function mostrarDocumento(contatoId: string): Promise<string | null> {
  const { supabase, papel, empresaId } = await empresaAtual();
  if (papel !== "dono" && papel !== "gestor") return null;
  const { data } = await supabase.from("contatos").select("documento").eq("id", contatoId).maybeSingle();
  await registrarEvento(supabase, empresaId, "mostrar_documento", "contatos", contatoId);
  return data?.documento ?? null;
}
