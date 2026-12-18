import { headers } from "next/headers";

// Texto e versão do aceite gravados junto com cada contato vindo de formulário ou chat público
export const VERSAO_POLITICA = "2026-12-v1";
export const TEXTO_CONSENTIMENTO = "Concordo que a empresa use meus dados para responder ao meu contato, conforme a Política de Privacidade.";

// IP de quem fez o pedido (para a auditoria)
export async function ipDoPedido() {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
}

// Grava um evento na auditoria (exportar, mostrar CPF, etc.); falha de auditoria nunca derruba a ação
export async function registrarEvento(supabase: { rpc: (f: string, a: Record<string, unknown>) => PromiseLike<unknown> }, empresaId: string | null, acao: string, tabela: string, registro: string | null, detalhe: Record<string, unknown> = {}) {
  if (!empresaId) return;
  try { await supabase.rpc("registrar_evento", { p_empresa: empresaId, p_acao: acao, p_tabela: tabela, p_registro: registro, p_detalhe: detalhe, p_ip: await ipDoPedido() }); } catch {}
}
