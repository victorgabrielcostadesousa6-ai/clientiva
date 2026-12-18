"use server";
// Verificação em duas etapas (aplicativo autenticador, TOTP) pelo Supabase Auth
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function iniciarCadastro(): Promise<{ id?: string; qr?: string; segredo?: string; erro?: string }> {
  const supabase = await criarClienteServidor();
  const { data: lista } = await supabase.auth.mfa.listFactors();
  // Remove tentativas anteriores que não foram confirmadas
  for (const f of lista?.all ?? []) if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Clientiva " + Date.now() });
  if (error || !data) return { erro: "Não foi possível iniciar. Tente de novo." };
  return { id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
}

export async function confirmarCadastro(_: unknown, form: FormData): Promise<{ erro?: string } | undefined> {
  const supabase = await criarClienteServidor();
  const id = String(form.get("id") ?? "");
  const codigo = String(form.get("codigo") ?? "").replace(/\D/g, "");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: id, code: codigo });
  if (error) return { erro: "Código incorreto. Confira o número no aplicativo e tente de novo." };
  redirect("/");
}

export async function verificarLogin(_: unknown, form: FormData): Promise<{ erro?: string } | undefined> {
  const supabase = await criarClienteServidor();
  const codigo = String(form.get("codigo") ?? "").replace(/\D/g, "");
  const { data: lista } = await supabase.auth.mfa.listFactors();
  const fator = lista?.totp?.[0];
  if (!fator) redirect("/mfa");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator.id, code: codigo });
  if (error) return { erro: "Código incorreto ou vencido. Digite o número atual do aplicativo." };
  redirect("/");
}

export async function desativarMfa() {
  const supabase = await criarClienteServidor();
  const { data: a } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (a?.currentLevel !== "aal2") return; // só desliga quem confirmou o código nesta sessão
  const { data: lista } = await supabase.auth.mfa.listFactors();
  for (const f of lista?.totp ?? []) await supabase.auth.mfa.unenroll({ factorId: f.id });
  redirect("/configuracoes");
}
