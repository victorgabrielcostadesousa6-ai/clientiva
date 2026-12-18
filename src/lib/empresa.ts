// Descobre a empresa e o papel do usuário logado.
// O RLS já limita o que volta; aqui só escolhemos a primeira empresa dele.
import { cache } from "react";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

// cache(): layout e página chamam várias vezes na mesma requisição; só a primeira vai ao banco
export const empresaAtual = cache(async function empresaAtual() {
  const supabase = await criarClienteServidor();
  // O proxy já validou o login nesta requisição; getClaims confere a assinatura localmente (sem nova ida ao servidor de login quando possível)
  const { data: cl } = await supabase.auth.getClaims();
  const uid = cl?.claims?.sub;
  if (!uid) redirect("/login");
  const auth = { user: { id: uid as string } };

  const buscar = () =>
    supabase.from("membros").select("papel, empresa_id, empresas(nome, financeiro_ativo, logo)").eq("usuario_id", auth.user!.id).limit(1).maybeSingle();
  const admP = supabase.from("administradores").select("usuario_id").eq("usuario_id", auth.user.id).maybeSingle();
  const [{ data: m0 }, { data: adm }] = await Promise.all([buscar(), admP]);
  let m = m0;
  if (!m) {
    // Primeiro acesso de quem foi convidado: entra na empresa do convite.
    await supabase.rpc("aceitar_convite");
    ({ data: m } = await buscar());
  }
  const ehAdmin = !!adm;
  if (!m) return { supabase, usuarioId: auth.user.id, empresaId: null, empresaNome: ehAdmin ? "Administração" : "Sem empresa", papel: null, ehAdmin, financeiro: false, logo: null as string | null };
  const emp = m.empresas as unknown as { nome: string; financeiro_ativo: boolean; logo: string | null } | null;
  return { supabase, usuarioId: auth.user.id, empresaId: m.empresa_id as string, empresaNome: emp?.nome ?? "", papel: m.papel as string, ehAdmin, financeiro: !!emp?.financeiro_ativo && m.papel !== "vendedor", logo: emp?.logo ?? null };
});

// Link do WhatsApp a partir do telefone (assume Brasil se vier sem código do país)
export function linkWhatsapp(telefone?: string | null) {
  const n = (telefone ?? "").replace(/\D/g, "");
  if (!n) return null;
  return `https://wa.me/${n.length <= 11 ? "55" + n : n}`;
}
