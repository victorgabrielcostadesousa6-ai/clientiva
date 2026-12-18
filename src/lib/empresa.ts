// Descobre a empresa e o papel do usuário logado.
// O RLS já limita o que volta; aqui só escolhemos a primeira empresa dele.
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function empresaAtual() {
  const supabase = await criarClienteServidor();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: m } = await supabase
    .from("membros")
    .select("papel, empresa_id, empresas(nome)")
    .eq("usuario_id", auth.user.id)
    .limit(1)
    .maybeSingle();
  if (!m) return { supabase, usuarioId: auth.user.id, empresaId: null, empresaNome: "Sem empresa", papel: null };
  const emp = m.empresas as unknown as { nome: string } | null;
  return { supabase, usuarioId: auth.user.id, empresaId: m.empresa_id as string, empresaNome: emp?.nome ?? "", papel: m.papel as string };
}

// Link do WhatsApp a partir do telefone (assume Brasil se vier sem código do país)
export function linkWhatsapp(telefone?: string | null) {
  const n = (telefone ?? "").replace(/\D/g, "");
  if (!n) return null;
  return `https://wa.me/${n.length <= 11 ? "55" + n : n}`;
}
