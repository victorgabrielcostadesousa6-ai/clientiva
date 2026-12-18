"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";
import { TIPOS_NOTIF } from "@/lib/notif-tipos";


export type Notif = { id: string; tipo: string; titulo: string; corpo: string | null; link: string | null; lida: boolean; criado_em: string };

export async function listarNotificacoes(): Promise<{ itens: Notif[]; naoLidas: number }> {
  const { supabase, usuarioId } = await empresaAtual();
  if (!usuarioId) return { itens: [], naoLidas: 0 };
  const [{ data }, { count }] = await Promise.all([
    supabase.from("notificacoes").select("id, tipo, titulo, corpo, link, lida, criado_em").order("criado_em", { ascending: false }).limit(25),
    supabase.from("notificacoes").select("id", { count: "exact", head: true }).eq("lida", false),
  ]);
  return { itens: (data ?? []) as Notif[], naoLidas: count ?? 0 };
}

export async function marcarLida(id: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("notificacoes").update({ lida: true }).eq("id", id);
}
export async function marcarTodasLidas() {
  const { supabase } = await empresaAtual();
  await supabase.from("notificacoes").update({ lida: true }).eq("lida", false);
}

const HOSTS_PUSH = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.microsoft\.com$/];

export async function salvarInscricao(i: { endpoint: string; p256dh: string; auth: string }) {
  const { supabase, usuarioId } = await empresaAtual();
  if (!usuarioId) return { ok: false };
  try { const u = new URL(i.endpoint); if (u.protocol !== "https:" || !HOSTS_PUSH.some((r) => r.test(u.hostname))) return { ok: false }; } catch { return { ok: false }; }
  await supabase.from("inscricoes_push").delete().eq("endpoint", i.endpoint);
  const { error } = await supabase.from("inscricoes_push").insert({ usuario_id: usuarioId, endpoint: i.endpoint, p256dh: i.p256dh.slice(0, 200), auth: i.auth.slice(0, 100) });
  return { ok: !error };
}
export async function removerInscricao(endpoint: string) {
  const { supabase } = await empresaAtual();
  await supabase.from("inscricoes_push").delete().eq("endpoint", endpoint);
}

export async function salvarPreferencias(f: FormData) {
  const { supabase, usuarioId } = await empresaAtual();
  if (!usuarioId) return;
  const ativos = new Set(f.getAll("tipo").map(String));
  const desativados = Object.keys(TIPOS_NOTIF).filter((t) => !ativos.has(t));
  await supabase.from("preferencias_notif").upsert({ usuario_id: usuarioId, desativados, push: f.get("push") === "on" });
  revalidatePath("/configuracoes");
}
