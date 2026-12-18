"use server";
import { revalidatePath } from "next/cache";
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
