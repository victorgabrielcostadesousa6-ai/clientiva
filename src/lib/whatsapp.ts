import type { SupabaseClient } from "@supabase/supabase-js";

export const JANELA_HORAS = 24; // regra da Meta: texto livre só até 24 h depois da última mensagem do cliente

export function janelaAberta(ultimaEntradaEm: string | null | undefined) {
  if (!ultimaEntradaEm) return false;
  return Date.now() - new Date(ultimaEntradaEm).getTime() < JANELA_HORAS * 3600 * 1000;
}

type Envio = { modo: "simulado" | "meta"; phone_number_id: string | null; token: string | null; ativo: boolean } | null;

// Envia uma resposta pelo WhatsApp e grava na conversa. Devolve texto de erro (ou null se deu certo).
export async function enviarWhatsapp(supabase: SupabaseClient, empresaId: string, conversaId: string, texto: string, usuarioId: string): Promise<string | null> {
  const { data: conv } = await supabase.from("conversas").select("id, chave").eq("id", conversaId).eq("canal", "whatsapp").maybeSingle();
  if (!conv) return "Conversa não encontrada.";
  const { data: cfg } = await supabase.rpc("whatsapp_envio", { p_empresa: empresaId, p_segredo: process.env.WHATSAPP_RPC_SEGREDO ?? null });
  const envio = cfg as Envio;
  const base = { empresa_id: empresaId, conversa_id: conversaId, direcao: "saida", texto, autor_id: usuarioId };

  if (!envio || envio.modo === "simulado") {
    await supabase.from("mensagens").insert({ ...base, status_envio: "simulada" });
    return null;
  }
  if (!envio.ativo || !envio.phone_number_id || !envio.token) return "O WhatsApp oficial ainda não está configurado.";

  const { data: ult } = await supabase.from("mensagens").select("criado_em").eq("conversa_id", conversaId).eq("direcao", "entrada").order("criado_em", { ascending: false }).limit(1).maybeSingle();
  if (!janelaAberta(ult?.criado_em)) return "Passaram mais de 24 horas desde a última mensagem do cliente. Pela regra do WhatsApp, só dá para enviar um modelo de mensagem aprovado.";

  const numero = String(conv.chave ?? "").split(":")[2];
  if (!numero) return "Número do cliente não encontrado.";
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${envio.phone_number_id}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${envio.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: numero, type: "text", text: { body: texto } }),
    });
    const j = (await r.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    if (!r.ok || !j.messages?.[0]?.id) return "O WhatsApp recusou o envio: " + (j.error?.message ?? "erro desconhecido").slice(0, 160);
    await supabase.from("mensagens").insert({ ...base, externo_id: j.messages[0].id, status_envio: "enviada" });
    return null;
  } catch {
    return "Não foi possível falar com o WhatsApp agora. Tente de novo.";
  }
}
