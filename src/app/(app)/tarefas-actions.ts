"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";
import { localParaIso } from "@/lib/datas";

export async function criarTarefa(f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  const titulo = String(f.get("titulo") ?? "").trim();
  const quando = String(f.get("data_hora") ?? "");
  if (!empresaId || !titulo || !quando) return;
  await supabase.from("tarefas").insert({
    empresa_id: empresaId,
    titulo,
    data_hora: localParaIso(quando),
    contato_id: String(f.get("contato_id") ?? "") || null,
    responsavel_id: usuarioId,
  });
  revalidatePath("/", "layout");
}

export async function concluirTarefa(id: string, concluida: boolean) {
  const { supabase } = await empresaAtual();
  await supabase.from("tarefas").update({ concluida }).eq("id", id);
  revalidatePath("/", "layout");
}

// Adia a tarefa: soma dias à data atual dela (ou a partir de agora, se já passou)
export async function adiarTarefa(id: string, dias: number) {
  const { supabase } = await empresaAtual();
  const { data: t } = await supabase.from("tarefas").select("data_hora").eq("id", id).maybeSingle();
  if (!t) return;
  const base = Math.max(new Date(t.data_hora).getTime(), Date.now());
  await supabase.from("tarefas").update({ data_hora: new Date(base + dias * 86400000).toISOString() }).eq("id", id);
  revalidatePath("/", "layout");
}

export async function apagarTarefa(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("tarefas").delete().eq("id", id);
  revalidatePath("/", "layout");
}

export async function registrarInteracao(contatoId: string, f: FormData) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  const descricao = String(f.get("descricao") ?? "").trim();
  if (!empresaId || !descricao) return;
  await supabase.from("interacoes").insert({
    empresa_id: empresaId,
    contato_id: contatoId,
    tipo: String(f.get("tipo") ?? "nota"),
    descricao,
    autor_id: usuarioId,
  });
  revalidatePath(`/contatos/${contatoId}`);
}

export async function apagarInteracao(id: string, contatoId: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("interacoes").delete().eq("id", id);
  revalidatePath(`/contatos/${contatoId}`);
}

type Item = { t: string; ok: boolean };
async function lerChecklist(id: string) {
  const { supabase } = await empresaAtual();
  const { data } = await supabase.from("tarefas").select("checklist").eq("id", id).maybeSingle();
  return { supabase, lista: ((data?.checklist as Item[] | null) ?? []) };
}
export async function adicionarItem(id: string, f: FormData) {
  const texto = String(f.get("item") ?? "").trim().slice(0, 120);
  if (!texto) return;
  const { supabase, lista } = await lerChecklist(id);
  if (lista.length >= 30) return;
  await supabase.from("tarefas").update({ checklist: [...lista, { t: texto, ok: false }] }).eq("id", id);
  revalidatePath("/", "layout");
}
export async function alternarItem(id: string, i: number) {
  const { supabase, lista } = await lerChecklist(id);
  if (!lista[i]) return;
  lista[i] = { ...lista[i], ok: !lista[i].ok };
  await supabase.from("tarefas").update({ checklist: lista }).eq("id", id);
  revalidatePath("/", "layout");
}
export async function removerItem(id: string, i: number) {
  const { supabase, lista } = await lerChecklist(id);
  await supabase.from("tarefas").update({ checklist: lista.filter((_, k) => k !== i) }).eq("id", id);
  revalidatePath("/", "layout");
}
export async function iniciarTimer(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("tarefas").update({ timer_inicio: new Date().toISOString() }).eq("id", id).is("timer_inicio", null);
  revalidatePath("/", "layout");
}
export async function pararTimer(id: string) {
  const { supabase } = await empresaAtual();
  const { data: t } = await supabase.from("tarefas").select("tempo_segundos, timer_inicio").eq("id", id).maybeSingle();
  if (!t?.timer_inicio) return;
  const dec = Math.max(0, Math.floor((Date.now() - new Date(t.timer_inicio).getTime()) / 1000));
  await supabase.from("tarefas").update({ tempo_segundos: t.tempo_segundos + dec, timer_inicio: null }).eq("id", id);
  revalidatePath("/", "layout");
}
