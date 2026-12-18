import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { fimDeHoje } from "@/lib/datas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { CasaApp } from "@/components/cabecalho";
import { sair } from "../login/actions";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  // A contagem de tarefas usa o id do login (lido localmente) e roda junto com a busca da empresa, sem esperar uma pela outra
  const contar = (async () => {
    const supabase = await criarClienteServidor();
    const { data: cl } = await supabase.auth.getClaims();
    const uid = cl?.claims?.sub;
    if (!uid) return 0;
    const { count } = await supabase.from("tarefas").select("id", { count: "exact", head: true })
      .eq("responsavel_id", uid).eq("concluida", false).lt("data_hora", fimDeHoje().toISOString());
    return count ?? 0;
  })();
  const [{ supabase, empresaNome, ehAdmin, financeiro, logo, papel }, pendentes] = await Promise.all([empresaAtual(), contar]);
  // Cadastro obrigatório da verificação em duas etapas (admin e dono): desligado até existir a opção
  // interna do app (biometria/PIN do aparelho). Quem já ativou continua sendo cobrado no login pelo proxy.
  const MFA_CADASTRO_OBRIGATORIO = false;
  if (MFA_CADASTRO_OBRIGATORIO && (ehAdmin || papel === "dono")) {
    const { data: a } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a?.nextLevel !== "aal2") redirect("/mfa");
  }
  const escuro = (await cookies()).get("tema")?.value === "escuro";
  return (
    <CasaApp escuro={escuro} logo={logo} empresa={empresaNome} sair={sair} ehAdmin={ehAdmin} financeiro={financeiro} gestao={papel === "dono" || papel === "gestor"} dono={papel === "dono"} pendentes={pendentes}>
      {children}
    </CasaApp>
  );
}
