import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { CadastrarMfa, VerificarLogin } from "./mfa-form";
import { sair } from "../login/actions";

export default async function Mfa() {
  const supabase = await criarClienteServidor();
  const { data: a } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (a?.currentLevel === "aal2") redirect("/");
  const entrando = a?.nextLevel === "aal2"; // já tem aplicativo cadastrado: só pede o código
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-champanhe/40 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Verificação em duas etapas</h1>
        <p className="mb-5 mt-1 text-sm text-bronze">{entrando ? "Mais uma confirmação para proteger a sua conta." : "Para proteger os dados dos seus clientes, ative a verificação em duas etapas."}</p>
        {entrando ? <VerificarLogin /> : <CadastrarMfa />}
        <form action={sair} className="mt-4 text-center"><button className="text-xs text-grafite/60 underline">Sair</button></form>
      </div>
    </main>
  );
}
