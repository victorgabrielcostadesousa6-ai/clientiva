"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

const TIPOS = ["abordagem", "data", "aniversario"];
export async function salvarModelo(id: string | null, f: FormData) {
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) return;
  const tipo = String(f.get("tipo") ?? "");
  const titulo = String(f.get("titulo") ?? "").trim().slice(0, 60);
  const texto = String(f.get("texto") ?? "").trim().slice(0, 1000);
  if (!TIPOS.includes(tipo) || !titulo || !texto) return;
  const mes = tipo === "data" ? Number(f.get("mes")) || null : null;
  const dia = tipo === "data" ? Number(f.get("dia")) || null : null;
  if (id) await supabase.from("modelos_mensagem").update({ tipo, titulo, texto, mes, dia }).eq("id", id);
  else await supabase.from("modelos_mensagem").insert({ empresa_id: empresaId, tipo, titulo, texto, mes, dia });
  revalidatePath("/mensagens");
}
export async function apagarModelo(id: string) {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono" && papel !== "gestor") return;
  await supabase.from("modelos_mensagem").delete().eq("id", id);
  revalidatePath("/mensagens");
}
