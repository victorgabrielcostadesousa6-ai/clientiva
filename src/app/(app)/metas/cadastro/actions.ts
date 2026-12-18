"use server";
import { lerValor } from "@/lib/numero";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";

const rxMes = /^\d{4}-\d{2}$/;
const num = (v: FormDataEntryValue | null) => Math.max(0, lerValor(v));
async function contexto(f: FormData) {
  const c = await empresaAtual();
  const mesRaw = String(f.get("mes") ?? "");
  if (!c.empresaId || (c.papel !== "dono" && c.papel !== "gestor") || !rxMes.test(mesRaw)) return null;
  return { ...c, empresaId: c.empresaId, mes: mesRaw + "-01", mesRaw };
}
const volta = (mes: string) => revalidatePath("/metas/cadastro");
const anterior = (mes: string) => { const [a, m] = mes.split("-").map(Number); const d = new Date(Date.UTC(a, m - 2, 1)); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`; };

// Salva a meta e o nível de cada vendedor do formulário
export async function salvarMetas(f: FormData) {
  const c = await contexto(f); if (!c) return;
  const { data: membros } = await c.supabase.from("membros").select("usuario_id").eq("empresa_id", c.empresaId).eq("papel", "vendedor");
  for (const m of membros ?? []) {
    const id = m.usuario_id as string;
    if (f.has(`meta_${id}`) && String(f.get(`meta_${id}`) ?? "").trim() !== "") {
      const valor = num(f.get(`meta_${id}`));
      await c.supabase.from("metas").upsert({ empresa_id: c.empresaId, usuario_id: id, mes: c.mes, valor }, { onConflict: "empresa_id,usuario_id,mes" });
    }
    if (f.has(`nivel_${id}`)) {
      const n = String(f.get(`nivel_${id}`) ?? "");
      await c.supabase.rpc("definir_nivel", { p_empresa: c.empresaId, p_usuario: id, p_nivel: n || null });
    }
  }
  volta(c.mesRaw);
}

// Copia as metas do mês anterior para os vendedores que ainda não têm meta neste mês
export async function copiarMesAnterior(f: FormData) {
  const c = await contexto(f); if (!c) return;
  const [{ data: ant }, { data: atual }] = await Promise.all([
    c.supabase.from("metas").select("usuario_id, valor").eq("mes", anterior(c.mes)),
    c.supabase.from("metas").select("usuario_id, valor").eq("mes", c.mes),
  ]);
  const tem = new Set((atual ?? []).filter((x) => Number(x.valor) > 0).map((x) => x.usuario_id));
  const linhas = (ant ?? []).filter((x) => !tem.has(x.usuario_id)).map((x) => ({ empresa_id: c.empresaId, usuario_id: x.usuario_id, mes: c.mes, valor: x.valor }));
  if (linhas.length) await c.supabase.from("metas").upsert(linhas, { onConflict: "empresa_id,usuario_id,mes" });
  volta(c.mesRaw);
}

// Aplica a meta padrão do nível a quem tem nível e ainda não tem meta neste mês
export async function aplicarPadrao(f: FormData) {
  const c = await contexto(f); if (!c) return;
  const [{ data: membros }, { data: niveis }, { data: atual }] = await Promise.all([
    c.supabase.from("membros").select("usuario_id, nivel_id").eq("empresa_id", c.empresaId).eq("papel", "vendedor"),
    c.supabase.from("niveis_vendedor").select("id, meta_padrao"),
    c.supabase.from("metas").select("usuario_id, valor").eq("mes", c.mes),
  ]);
  const tem = new Set((atual ?? []).filter((x) => Number(x.valor) > 0).map((x) => x.usuario_id));
  const linhas = (membros ?? []).filter((m) => m.nivel_id && !tem.has(m.usuario_id)).map((m) => ({ empresa_id: c.empresaId, usuario_id: m.usuario_id, mes: c.mes, valor: niveis?.find((n) => n.id === m.nivel_id)?.meta_padrao ?? 0 })).filter((l) => Number(l.valor) > 0);
  if (linhas.length) await c.supabase.from("metas").upsert(linhas, { onConflict: "empresa_id,usuario_id,mes" });
  volta(c.mesRaw);
}

export async function salvarNivel(f: FormData) {
  const c = await empresaAtual();
  if (!c.empresaId || (c.papel !== "dono" && c.papel !== "gestor")) return;
  const nome = String(f.get("nome") ?? "").trim().slice(0, 40);
  const meta = num(f.get("meta_padrao"));
  const id = String(f.get("id") ?? "");
  if (!nome) return;
  if (id) await c.supabase.from("niveis_vendedor").update({ nome, meta_padrao: meta }).eq("id", id);
  else await c.supabase.from("niveis_vendedor").insert({ empresa_id: c.empresaId, nome, meta_padrao: meta });
  revalidatePath("/metas/cadastro");
}
export async function excluirNivel(id: string) {
  const c = await empresaAtual();
  if (!c.empresaId || (c.papel !== "dono" && c.papel !== "gestor")) return;
  await c.supabase.from("niveis_vendedor").delete().eq("id", id);
  revalidatePath("/metas/cadastro");
}
export async function niveisPadrao() {
  const c = await empresaAtual();
  if (!c.empresaId || (c.papel !== "dono" && c.papel !== "gestor")) return;
  await c.supabase.from("niveis_vendedor").upsert(["Júnior", "Pleno", "Sênior"].map((nome, ordem) => ({ empresa_id: c.empresaId, nome, ordem })), { onConflict: "empresa_id,nome", ignoreDuplicates: true });
  revalidatePath("/metas/cadastro");
}
