"use server";
import { lerValor } from "@/lib/numero";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";

const num = (v: FormDataEntryValue | null, pad = 0) => { const n = String(v ?? "").trim() === "" ? NaN : lerValor(v); return Number.isFinite(n) && n >= 0 ? n : pad; };

export async function gerarOrcamento(negocioId: string) {
  const { supabase, empresaId } = await empresaAtual();
  if (!empresaId) return;
  const { data: ja } = await supabase.from("orcamentos").select("id").eq("negocio_id", negocioId).limit(1).maybeSingle();
  if (ja) redirect(`/funil/${negocioId}/orcamento`);
  const { data: n } = await supabase.from("negocios").select("titulo, valor, produtos(nome)").eq("id", negocioId).maybeSingle();
  if (!n) return;
  const { data: ult } = await supabase.from("orcamentos").select("numero").eq("empresa_id", empresaId).order("numero", { ascending: false }).limit(1).maybeSingle();
  const validade = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
  const { data: o } = await supabase.from("orcamentos").insert({ empresa_id: empresaId, negocio_id: negocioId, numero: (ult?.numero ?? 0) + 1, validade }).select("id").single();
  if (o) await supabase.from("orcamento_itens").insert({ empresa_id: empresaId, orcamento_id: o.id, descricao: (n.produtos as unknown as { nome: string } | null)?.nome ?? n.titulo, quantidade: 1, valor_unit: Number(n.valor) });
  redirect(`/funil/${negocioId}/orcamento`);
}
export async function adicionarItemOrc(negocioId: string, orcId: string, f: FormData) {
  const { supabase, empresaId } = await empresaAtual();
  const descricao = String(f.get("descricao") ?? "").trim().slice(0, 200);
  if (!empresaId || !descricao) return;
  const q = num(f.get("quantidade"), 1) || 1;
  await supabase.from("orcamento_itens").insert({ empresa_id: empresaId, orcamento_id: orcId, descricao, quantidade: q, valor_unit: num(f.get("valor_unit")) });
  revalidatePath(`/funil/${negocioId}/orcamento`);
}
export async function removerItemOrc(negocioId: string, itemId: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("orcamento_itens").delete().eq("id", itemId);
  revalidatePath(`/funil/${negocioId}/orcamento`);
}
export async function salvarOrcamento(negocioId: string, orcId: string, f: FormData) {
  const { supabase } = await empresaAtual();
  const v = String(f.get("validade") ?? "");
  await supabase.from("orcamentos").update({
    validade: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null, desconto: num(f.get("desconto")),
    observacoes: String(f.get("observacoes") ?? "").trim().slice(0, 1000) || null,
  }).eq("id", orcId);
  revalidatePath(`/funil/${negocioId}/orcamento`);
}
