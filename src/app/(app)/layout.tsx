import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { fimDeHoje } from "@/lib/datas";
import { CasaApp } from "@/components/cabecalho";
import { sair } from "../login/actions";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const { supabase, usuarioId, empresaNome, ehAdmin, financeiro, logo, papel } = await empresaAtual();
  // Cadastro obrigatório da verificação em duas etapas (admin e dono): desligado até existir a opção
  // interna do app (biometria/PIN do aparelho). Quem já ativou continua sendo cobrado no login pelo proxy.
  const MFA_CADASTRO_OBRIGATORIO = false;
  if (MFA_CADASTRO_OBRIGATORIO && (ehAdmin || papel === "dono")) {
    const { data: a } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a?.nextLevel !== "aal2") redirect("/mfa");
  }
  // Número de tarefas suas que vencem até hoje (aparece no menu e no sino)
  const { count } = await supabase.from("tarefas").select("id", { count: "exact", head: true })
    .eq("responsavel_id", usuarioId).eq("concluida", false).lt("data_hora", fimDeHoje().toISOString());
  const escuro = (await cookies()).get("tema")?.value === "escuro";
  return (
    <CasaApp escuro={escuro} logo={logo} empresa={empresaNome} sair={sair} ehAdmin={ehAdmin} financeiro={financeiro} gestao={papel === "dono" || papel === "gestor"} dono={papel === "dono"} pendentes={count ?? 0}>
      {children}
    </CasaApp>
  );
}
