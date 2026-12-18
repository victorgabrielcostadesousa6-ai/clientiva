"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

export async function adicionarProduto(f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const nome = String(f.get("nome") ?? "").trim();
  if (!empresaId || !nome) return;
  const valor = Number(String(f.get("valor") ?? "0").replace(/\./g, "").replace(",", ".")) || 0;
  await supabase.from("produtos").insert({ empresa_id: empresaId, nome, valor_padrao: valor });
  revalidatePath("/configuracoes");
}

export async function apagarProduto(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("produtos").delete().eq("id", id);
  revalidatePath("/configuracoes");
}
