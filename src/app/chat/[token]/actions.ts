"use server";
import { TEXTO_CONSENTIMENTO, VERSAO_POLITICA } from "@/lib/lgpd";
import { criarClienteServidor } from "@/lib/supabase/server";

// Chat público do site: o banco valida o link da empresa e os tamanhos. A chave identifica o visitante.
export async function iniciarChat(token: string, f: FormData): Promise<string | null> {
  if (String(f.get("site") ?? "")) return null; // campo-isca contra robôs
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("chat_iniciar", {
    p_token: token, p_nome: String(f.get("nome") ?? ""), p_contato: String(f.get("contato") ?? ""), p_texto: String(f.get("texto") ?? ""),
    p_consentimento: f.get("consentimento") === "on", p_texto_consent: TEXTO_CONSENTIMENTO, p_versao: VERSAO_POLITICA,
  });
  return typeof data === "string" ? data : null;
}
export async function enviarMensagemChat(chave: string, texto: string): Promise<boolean> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("chat_enviar", { p_chave: chave, p_texto: texto });
  return data === true;
}
export async function lerChat(chave: string): Promise<{ d: string; t: string; em: string }[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("chat_ler", { p_chave: chave });
  return Array.isArray(data) ? data : [];
}
