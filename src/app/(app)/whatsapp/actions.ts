"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";

export async function salvarAgente(f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || papel !== "dono") return;
  const hi = Math.min(23, Math.max(0, Number(f.get("hora_inicio")) || 8));
  const hf = Math.min(24, Math.max(1, Number(f.get("hora_fim")) || 18));
  await supabase.from("agente_whatsapp").upsert({
    empresa_id: empresaId, ativo: f.get("ativo") === "on",
    saudacao_id: String(f.get("saudacao_id") ?? "") || null,
    fora_horario: String(f.get("fora_horario") ?? "").trim().slice(0, 500) || null,
    hora_inicio: hi, hora_fim: hf,
  });
  revalidatePath("/whatsapp");
}
export async function adicionarRegra(f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || papel !== "dono") return;
  const gatilho = String(f.get("gatilho") ?? "").trim().toLowerCase().slice(0, 60);
  const modelo_id = String(f.get("modelo_id") ?? "");
  if (!gatilho || !modelo_id) return;
  await supabase.from("agente_regras").insert({ empresa_id: empresaId, gatilho, modelo_id });
  revalidatePath("/whatsapp");
}
export async function apagarRegra(id: string) {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono") return;
  await supabase.from("agente_regras").delete().eq("id", id);
  revalidatePath("/whatsapp");
}

export async function salvarCanal(f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || papel !== "dono") return;
  const modo = f.get("modo") === "meta" ? "meta" : "simulado";
  await supabase.rpc("whatsapp_salvar_canal", {
    p_empresa: empresaId, p_modo: modo,
    p_phone_number_id: String(f.get("phone_number_id") ?? "").replace(/\D/g, "").slice(0, 30),
    p_waba: String(f.get("waba_id") ?? "").replace(/\D/g, "").slice(0, 30),
    p_numero: String(f.get("numero") ?? "").slice(0, 30),
    p_token: String(f.get("token") ?? "").trim().slice(0, 1000),
  });
  revalidatePath("/whatsapp");
}

export async function simularMensagem(f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) return;
  const { data: conv } = await supabase.rpc("whatsapp_simular", {
    p_empresa: empresaId,
    p_nome: String(f.get("nome") ?? "").slice(0, 120),
    p_telefone: String(f.get("telefone") ?? "").slice(0, 30),
    p_texto: String(f.get("texto") ?? "").slice(0, 1000),
  });
  revalidatePath("/caixa");
  if (conv) redirect(`/caixa/${conv}`);
}
