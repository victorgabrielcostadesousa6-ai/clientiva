"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "0").replace(/\./g, "").replace(",", ".")) || 0;

export async function adicionarLancamento(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const descricao = String(f.get("descricao") ?? "").trim();
  const valor = num(f.get("valor"));
  const tipo = f.get("tipo") === "despesa" ? "despesa" : "receita";
  if (!empresaId || !descricao || valor <= 0) return;
  await supabase.from("lancamentos").insert({
    empresa_id: empresaId, tipo, descricao, valor,
    categoria: String(f.get("categoria") ?? "").trim() || null,
    data: String(f.get("data") ?? "") || undefined,
    pago: f.get("pago") === "on",
  });
  revalidatePath("/financeiro");
}
export async function alternarPago(id: string, pago: boolean) {
  const { supabase } = await empresaAtual();
  await supabase.from("lancamentos").update({ pago: !pago }).eq("id", id);
  revalidatePath("/financeiro");
}
export async function apagarLancamento(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("lancamentos").delete().eq("id", id);
  revalidatePath("/financeiro");
}
