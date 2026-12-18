// Descobre a empresa e o papel do usuário logado.
// O RLS já limita o que volta; aqui só escolhemos a primeira empresa dele.
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function empresaAtual() {
  const supabase = await criarClienteServidor();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const buscar = () =>
    supabase.from("membros").select("papel, empresa_id, empresas(nome, financeiro_ativo, logo)").eq("usuario_id", auth.user!.id).limit(1).maybeSingle();
  let { data: m } = await buscar();
  if (!m) {
    // Primeiro acesso de quem foi convidado: entra na empresa do convite.
    await supabase.rpc("aceitar_convite");
    ({ data: m } = await buscar());
  }
  const { data: adm } = await supabase.from("administradores").select("usuario_id").eq("usuario_id", auth.user.id).maybeSingle();
  const ehAdmin = !!adm;
  if (!m) return { supabase, usuarioId: auth.user.id, empresaId: null, empresaNome: ehAdmin ? "Administração" : "Sem empresa", papel: null, ehAdmin, financeiro: false, logo: null as string | null };
  const emp = m.empresas as unknown as { nome: string; financeiro_ativo: boolean; logo: string | null } | null;
  return { supabase, usuarioId: auth.user.id, empresaId: m.empresa_id as string, empresaNome: emp?.nome ?? "", papel: m.papel as string, ehAdmin, financeiro: !!emp?.financeiro_ativo && m.papel !== "vendedor", logo: emp?.logo ?? null };
}

// Link do WhatsApp a partir do telefone (assume Brasil se vier sem código do país)
export function linkWhatsapp(telefone?: string | null) {
  const n = (telefone ?? "").replace(/\D/g, "");
  if (!n) return null;
  return `https://wa.me/${n.length <= 11 ? "55" + n : n}`;
}
