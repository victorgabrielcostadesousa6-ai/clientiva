"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";

const volta = (erro?: string) => { revalidatePath("/configuracoes"); redirect("/configuracoes" + (erro ? `?erro=${encodeURIComponent(erro)}` : "")); };
const num = (v: FormDataEntryValue | null) => Number(String(v ?? "0").replace(/\./g, "").replace(",", ".")) || 0;

// ---- Produtos (dono e gestor)
export async function adicionarProduto(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  if (!empresaId || !nome) return;
  await supabase.from("produtos").insert({ empresa_id: empresaId, nome, valor_padrao: num(f.get("valor")) });
  revalidatePath("/configuracoes");
}
export async function apagarProduto(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("produtos").delete().eq("id", id);
  revalidatePath("/configuracoes");
}

// ---- Empresa (dono)
export async function salvarEmpresa(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  if (!empresaId || !nome) return volta("Informe o nome da empresa.");
  const { error } = await supabase.from("empresas").update({ nome }).eq("id", empresaId);
  return volta(error ? "Sem permissão para alterar a empresa." : undefined);
}

// ---- Módulo financeiro (dono liga/desliga)
export async function alternarFinanceiro(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return volta();
  const { error } = await supabase.from("empresas").update({ financeiro_ativo: f.get("ativo") === "1" }).eq("id", empresaId);
  return volta(error ? "Sem permissão para alterar." : undefined);
}

// ---- Funis e etapas (dono)
export async function criarFunil(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  const modelo = String(f.get("modelo") ?? "vazio");
  if (!empresaId || !nome) return volta("Informe o nome do funil.");
  const { error } = await supabase.rpc("criar_funil_modelo", { p_empresa: empresaId, p_nome: nome, p_modelo: modelo });
  return volta(error ? "Não foi possível criar o funil." : undefined);
}
export async function renomearFunil(id: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim().slice(0, 60);
  if (nome) await supabase.from("funis").update({ nome }).eq("id", id);
  return volta();
}
export async function apagarFunil(id: string) {
  const { supabase } = await empresaAtual();
  const { count } = await supabase.from("funis").select("id", { count: "exact", head: true });
  if ((count ?? 0) <= 1) return volta("A empresa precisa ter pelo menos um funil.");
  const { error } = await supabase.from("funis").delete().eq("id", id);
  return volta(error ? "Este funil tem negócios. Mova-os para outro funil antes de apagar." : undefined);
}
export async function adicionarEtapa(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  const funilId = String(f.get("funil_id") ?? "");
  if (!empresaId || !nome || !funilId) return volta();
  const { data: ult } = await supabase.from("etapas_funil").select("ordem").eq("funil_id", funilId).order("ordem", { ascending: false }).limit(1).maybeSingle();
  await supabase.from("etapas_funil").insert({ empresa_id: empresaId, funil_id: funilId, nome, ordem: (ult?.ordem ?? 0) + 1, tipo: String(f.get("tipo") ?? "aberta") });
  return volta();
}
export async function renomearEtapa(id: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  if (nome) await supabase.from("etapas_funil").update({ nome }).eq("id", id);
  return volta();
}
export async function moverEtapa(id: string, direcao: -1 | 1) {
  const { supabase } = await empresaAtual();
  const { data: atual } = await supabase.from("etapas_funil").select("funil_id").eq("id", id).maybeSingle();
  if (!atual) return volta();
  const { data: lista } = await supabase.from("etapas_funil").select("id, ordem").eq("funil_id", atual.funil_id).order("ordem");
  if (!lista) return volta();
  const i = lista.findIndex((e) => e.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= lista.length) return volta();
  await supabase.from("etapas_funil").update({ ordem: lista[j].ordem }).eq("id", lista[i].id);
  await supabase.from("etapas_funil").update({ ordem: lista[i].ordem }).eq("id", lista[j].id);
  return volta();
}
export async function apagarEtapa(id: string) {
  const { supabase } = await empresaAtual();
  const { error } = await supabase.from("etapas_funil").delete().eq("id", id);
  return volta(error ? "Esta etapa tem negócios. Mova-os para outra etapa antes de apagar." : undefined);
}

// ---- Origens (dono)
export async function adicionarOrigem(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  if (empresaId && nome) await supabase.from("origens").insert({ empresa_id: empresaId, nome });
  return volta();
}
export async function apagarOrigem(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("origens").delete().eq("id", id);
  return volta();
}

// ---- Equipe (dono)
export async function convidar(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const papel = String(f.get("papel") ?? "vendedor");
  if (!empresaId || !email) return volta("Informe o e-mail.");
  const { error } = await supabase.from("convites").insert({ empresa_id: empresaId, email, papel });
  return volta(error ? "Não foi possível convidar (já existe convite para esse e-mail?)." : undefined);
}
export async function cancelarConvite(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("convites").delete().eq("id", id);
  return volta();
}
export async function mudarPapel(usuarioId: string, f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (empresaId) await supabase.from("membros").update({ papel: String(f.get("papel")) }).eq("empresa_id", empresaId).eq("usuario_id", usuarioId);
  return volta();
}
export async function removerMembro(usuarioId: string) {
  const { supabase, empresaId } = await empresaAtual();
  if (empresaId) await supabase.from("membros").delete().eq("empresa_id", empresaId).eq("usuario_id", usuarioId);
  return volta();
}

// ---- Formulário público de captação (dono)
export async function renovarTokenFormulario() {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return volta();
  const { error } = await supabase.rpc("renovar_token_formulario", { p_empresa: empresaId });
  return volta(error ? "Só o dono pode renovar o link." : undefined);
}

// ---- Metas mensais (dono e gestor)
export async function salvarMeta(usuarioId: string, f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return volta();
  const mes = mesAtual().inicio.toISOString().slice(0, 7) + "-01";
  const valor = num(f.get("valor"));
  const { error } = await supabase.from("metas").upsert({ empresa_id: empresaId, usuario_id: usuarioId, mes, valor }, { onConflict: "empresa_id,usuario_id,mes" });
  return volta(error ? "Não foi possível salvar a meta." : undefined);
}

// ---- Campos personalizados dos contatos (dono)
export async function adicionarCampo(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim().slice(0, 40);
  const tipo = ["texto", "numero", "data"].includes(String(f.get("tipo"))) ? String(f.get("tipo")) : "texto";
  if (!empresaId || !nome) return volta();
  const { data: ult } = await supabase.from("campos_personalizados").select("ordem").order("ordem", { ascending: false }).limit(1).maybeSingle();
  await supabase.from("campos_personalizados").insert({ empresa_id: empresaId, nome, tipo, ordem: (ult?.ordem ?? 0) + 1 });
  return volta();
}
export async function apagarCampo(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("campos_personalizados").delete().eq("id", id);
  return volta();
}

// ---- Logo da empresa (dono)
export async function salvarLogo(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const logo = String(f.get("logo") ?? "");
  if (!empresaId || !["original", "orbita", "estrela", "elo"].includes(logo)) return volta();
  const { error } = await supabase.from("empresas").update({ logo: logo === "original" ? null : logo }).eq("id", empresaId);
  return volta(error ? "Sem permissão para alterar a logo." : undefined);
}

// ---- Radar de leads quentes e frios (dono): regras por empresa
export async function salvarRegrasLead(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return volta();
  const n = (k: string, min: number, max: number, pad: number) => { const v = Number(String(f.get(k) ?? "").replace(",", ".")); return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : pad; };
  const regras = {
    quente: n("quente", 1, 1000, 50), morno: n("morno", 1, 1000, 20), meia_vida_dias: n("meia_vida_dias", 1, 365, 14),
    pontos: { ligacao: n("p_ligacao", 0, 100, 15), reuniao: n("p_reuniao", 0, 100, 25), mensagem: n("p_mensagem", 0, 100, 10), nota: n("p_nota", 0, 100, 3) },
  };
  if (regras.morno >= regras.quente) return volta("O limite de morno precisa ser menor que o de quente.");
  const { error } = await supabase.from("empresas").update({ regras_lead: regras }).eq("id", empresaId);
  return volta(error ? "Sem permissão para alterar as regras." : undefined);
}

// ---- Tarefa automática por etapa e webhook de saída (dono)
export async function salvarTarefaAuto(id: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const titulo = String(f.get("titulo") ?? "").trim().slice(0, 120) || null;
  const dias = Math.min(365, Math.max(0, Math.round(Number(f.get("dias") ?? 1)) || 0));
  await supabase.from("etapas_funil").update({ tarefa_titulo: titulo, tarefa_dias: titulo ? dias : null }).eq("id", id);
  return volta();
}
export async function salvarWebhook(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return volta();
  const url = String(f.get("url") ?? "").trim() || null;
  const { error } = await supabase.from("empresa_segredos").update({ webhook_url: url }).eq("empresa_id", empresaId);
  return volta(error ? "Endereço inválido. Use um link https:// público." : undefined);
}

export async function salvarProbabilidade(id: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const v = Math.min(100, Math.max(0, Math.round(Number(f.get("prob") ?? 0)) || 0));
  await supabase.from("etapas_funil").update({ probabilidade: v }).eq("id", id);
  return volta();
}

export async function salvarAutomacoes(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return volta();
  const automacoes = { followup: f.get("followup") === "on", aniversario: f.get("aniversario") === "on", reativacao: f.get("reativacao") === "on" };
  const { error } = await supabase.from("empresas").update({ automacoes, rodizio: f.get("rodizio") === "on" }).eq("id", empresaId);
  return volta(error ? "Sem permissão para alterar." : undefined);
}

export async function salvarCorEtapa(id: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const cor = String(f.get("cor") ?? "");
  const limpar = f.get("padrao") !== null;
  if (!limpar && !/^#[0-9a-fA-F]{6}$/.test(cor)) return volta();
  await supabase.from("etapas_funil").update({ cor: limpar ? null : cor }).eq("id", id);
  return volta();
}
